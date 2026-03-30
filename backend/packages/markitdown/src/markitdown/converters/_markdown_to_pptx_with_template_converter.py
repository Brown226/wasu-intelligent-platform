from typing import Any, BinaryIO, Optional
from io import BytesIO
from pptx import Presentation
from pptx.util import Pt, Inches
from pptx.enum.text import PP_ALIGN
import re

from .._reverse_converter import ReverseDocumentConverter, ReverseConverterResult
from .._stream_info import StreamInfo
from ..converter_utils import (
    MarkdownParser,
    MarkdownElement,
    ElementType,
)
from ..converter_utils.template_parser import TemplateParser
from ..converter_utils.placeholder_replacer import PlaceholderReplacer
from ..converter_utils.layout_mapper import LayoutMapper
from ..converter_utils.content_paginator import ContentPaginator


class MarkdownToPptxWithTemplateConverter(ReverseDocumentConverter):
    """基于模板的Markdown到PPT转换器"""

    def __init__(self, template_path: Optional[str] = None):
        self.parser = MarkdownParser()
        self.template_path = template_path
        self.template_parser: Optional[TemplateParser] = None
        self.layout_mapper: Optional[LayoutMapper] = None
        self.content_paginator: Optional[ContentPaginator] = None

    def accepts(
        self,
        file_stream: BinaryIO,
        stream_info: StreamInfo,
        output_format: str,
        **kwargs: Any,
    ) -> bool:
        """
        检查转换器是否可以处理转换

        Parameters:
        - file_stream: 要转换的文件流（Markdown）
        - stream_info: 包含文件元数据的StreamInfo对象
        - output_format: 期望的输出格式
        - kwargs: 额外的关键字参数

        Returns:
        - bool: 转换器是否可以处理转换
        """
        return output_format.lower() == 'pptx' and (
            stream_info.extension in ['.md', '.markdown', '.txt'] or
            stream_info.mimetype in ['text/markdown', 'text/plain']
        )

    def convert(
        self,
        file_stream: BinaryIO,
        stream_info: StreamInfo,
        output_format: str,
        **kwargs: Any,
    ) -> ReverseConverterResult:
        """
        使用模板将Markdown转换为PPT格式

        Parameters:
        - file_stream: 要转换的文件流（Markdown）
        - stream_info: 包含文件元数据的StreamInfo对象
        - output_format: 期望的输出格式
        - kwargs: 额外的关键字参数，包括：
            - template_path: PPT模板文件路径（可选）
            - use_template: 是否使用模板（默认为True）

        Returns:
        - ReverseConverterResult: 转换结果
        """
        markdown_content = file_stream.read().decode('utf-8')
        elements = self.parser.parse(markdown_content)

        template_path = kwargs.get('template_path') or self.template_path
        use_template = kwargs.get('use_template', True)

        if use_template and template_path:
            return self._convert_with_template(markdown_content, elements, template_path, stream_info)
        else:
            return self._convert_without_template(markdown_content, elements, stream_info)

    def _convert_with_template(
        self,
        markdown_content: str,
        elements: list,
        template_path: str,
        stream_info: StreamInfo
    ) -> ReverseConverterResult:
        """
        使用模板转换Markdown

        Parameters:
        - markdown_content: Markdown内容
        - elements: 解析后的元素列表
        - template_path: 模板路径
        - stream_info: StreamInfo对象

        Returns:
        - ReverseConverterResult: 转换结果
        """
        try:
            presentation = Presentation(template_path)

            self.template_parser = TemplateParser(template_path)
            self.layout_mapper = LayoutMapper(template_path)
            self.content_paginator = ContentPaginator(presentation)

            validation_result = self.template_parser.validate_template()

            if not validation_result['is_valid']:
                raise RuntimeError(f"模板验证失败: {'; '.join(validation_result['errors'])}")

            template_info = self.template_parser.parse()

            title = self.parser.get_document_title(markdown_content)

            replacements = self._extract_replacements(elements, title)
            replacer = PlaceholderReplacer(presentation)
            replacer.replace_placeholders(replacements)

            self._fill_content_slides(presentation, elements, template_info)

            output_stream = BytesIO()
            presentation.save(output_stream)
            output_stream.seek(0)

            return ReverseConverterResult(
                output_stream=output_stream,
                output_format='pptx',
                title=title or stream_info.filename
            )
        except Exception as e:
            raise RuntimeError(f"模板转换失败: {str(e)}") from e

    def _convert_without_template(
        self,
        markdown_content: str,
        elements: list,
        stream_info: StreamInfo
    ) -> ReverseConverterResult:
        """
        不使用模板转换Markdown（使用默认模板）

        Parameters:
        - markdown_content: Markdown内容
        - elements: 解析后的元素列表
        - stream_info: StreamInfo对象

        Returns:
        - ReverseConverterResult: 转换结果
        """
        try:
            presentation = Presentation()

            title = self.parser.get_document_title(markdown_content)

            title_slide = presentation.slides.add_slide(presentation.slide_layouts[0])
            title = title or "演示文稿"
            title_slide.shapes.title.text = title
            title_slide.placeholders[1].text = ""

            for element in elements:
                self._add_element_to_presentation(presentation, element)

            output_stream = BytesIO()
            presentation.save(output_stream)
            output_stream.seek(0)

            return ReverseConverterResult(
                output_stream=output_stream,
                output_format='pptx',
                title=title
            )
        except Exception as e:
            raise RuntimeError(f"无模板转换失败: {str(e)}") from e

    def _extract_replacements(self, elements: list, title: Optional[str]) -> dict:
        """
        从元素中提取替换内容（基于语义的智能映射）

        Parameters:
        - elements: 元素列表
        - title: 文档标题

        Returns:
        - dict: 替换字典
        """
        replacements = {}

        if title:
            replacements['title'] = title
            replacements['TITLE'] = title
            replacements['main_title'] = title
            replacements['MAIN_TITLE'] = title

        for element in elements:
            if element.type == ElementType.HEADING:
                if element.level == 1:
                    replacements['main_title'] = element.content
                    replacements['MAIN_TITLE'] = element.content
                    replacements['title'] = element.content
                    replacements['TITLE'] = element.content
                elif element.level == 2:
                    replacements['subtitle'] = element.content
                    replacements['SUBTITLE'] = element.content
                    replacements['heading'] = element.content
                    replacements['HEADING'] = element.content
                elif element.level == 3:
                    replacements['section_title'] = element.content
                    replacements['SECTION_TITLE'] = element.content
                else:
                    replacements['subheading'] = element.content
                    replacements['SUBHEADING'] = element.content

            elif element.type == ElementType.PARAGRAPH:
                if 'content' not in replacements:
                    replacements['content'] = element.content
                    replacements['CONTENT'] = element.content
                else:
                    replacements['content'] += '\n\n' + element.content
                    replacements['CONTENT'] += '\n\n' + element.content

            elif element.type == ElementType.LIST:
                list_text = self._format_list_to_text(element)
                if 'list_content' not in replacements:
                    replacements['list_content'] = list_text
                    replacements['LIST_CONTENT'] = list_text
                else:
                    replacements['list_content'] += '\n\n' + list_text
                    replacements['LIST_CONTENT'] += '\n\n' + list_text

        replacements['date'] = self._get_current_date()
        replacements['DATE'] = self._get_current_date()

        return replacements

    def _format_list_to_text(self, element: MarkdownElement) -> str:
        """
        将列表元素格式化为文本

        Parameters:
        - element: 列表元素

        Returns:
        - str: 格式化后的文本
        """
        items = []
        for item in element.children or []:
            if item.type == ElementType.LIST_ITEM:
                is_ordered = item.attributes.get('is_ordered', False)
                indent = item.attributes.get('indent', 0)
                prefix = f"{indent // 2 + 1}. " if is_ordered else "• " + "  " * (indent // 2)
                items.append(prefix + item.content)
        return '\n'.join(items)

    def _get_current_date(self) -> str:
        """
        获取当前日期

        Returns:
        - str: 当前日期字符串
        """
        from datetime import datetime
        return datetime.now().strftime('%Y年%m月%d日')

    def _fill_content_slides(self, presentation: Presentation, elements: list, template_info):
        """
        填充内容幻灯片

        Parameters:
        - presentation: 演示文稿对象
        - elements: 元素列表
        - template_info: 模板信息
        """
        try:
            content_slides = []
            for idx, slide in enumerate(presentation.slides):
                if idx > 0:
                    content_slides.append(slide)

            current_slide_index = 0
            current_content = []

            for element in elements:
                if element.type == ElementType.HEADING:
                    if current_content:
                        self._add_content_to_slide(content_slides, current_slide_index, current_content)
                        current_slide_index += 1
                        current_content = []

                    if element.level == 1:
                        continue
                    else:
                        current_content.append({
                            'type': 'heading',
                            'level': element.level,
                            'content': element.content
                        })

                elif element.type == ElementType.PARAGRAPH:
                    current_content.append({
                        'type': 'paragraph',
                        'content': element.content
                    })

                elif element.type == ElementType.LIST:
                    list_items = []
                    for item in element.children or []:
                        if item.type == ElementType.LIST_ITEM:
                            is_ordered = item.attributes.get('is_ordered', False)
                            prefix = f"{item.attributes.get('indent', 0) // 2 + 1}. " if is_ordered else "• "
                            list_items.append(prefix + item.content)

                    current_content.append({
                        'type': 'list',
                        'items': list_items
                    })

            if current_content:
                self._add_content_to_slide(content_slides, current_slide_index, current_content)
        except Exception as e:
            raise RuntimeError(f"填充内容幻灯片失败: {str(e)}") from e

    def _add_content_to_slide(self, content_slides: list, slide_index: int, content: list):
        """
        添加内容到幻灯片

        Parameters:
        - content_slides: 内容幻灯片列表
        - slide_index: 幻灯片索引
        - content: 内容列表
        """
        if slide_index >= len(content_slides):
            return

        slide = content_slides[slide_index]

        for shape in slide.shapes:
            if shape.has_text_frame:
                text_frame = shape.text_frame
                text_frame.clear()

                for item in content:
                    if item['type'] == 'heading':
                        p = text_frame.add_paragraph()
                        p.text = item['content']
                        p.font.size = Pt(24)
                        p.font.bold = True

                    elif item['type'] == 'paragraph':
                        p = text_frame.add_paragraph()
                        p.text = item['content']
                        p.font.size = Pt(18)

                    elif item['type'] == 'list':
                        for list_item in item['items']:
                            p = text_frame.add_paragraph()
                            p.text = list_item
                            p.font.size = Pt(18)
                            p.level = 1

                break

    def _add_element_to_presentation(self, presentation: Presentation, element: MarkdownElement):
        """
        添加元素到演示文稿

        Parameters:
        - presentation: 演示文稿对象
        - element: Markdown元素
        """
        if element.type == ElementType.HEADING:
            slide = presentation.slides.add_slide(presentation.slide_layouts[0])
            slide.shapes.title.text = element.content
            slide.placeholders[1].text = ""

        elif element.type == ElementType.PARAGRAPH:
            slide = presentation.slides.add_slide(presentation.slide_layouts[1])
            slide.shapes.title.text = ""
            slide.placeholders[1].text = element.content

        elif element.type == ElementType.LIST:
            slide = presentation.slides.add_slide(presentation.slide_layouts[1])
            slide.shapes.title.text = ""

            text_frame = slide.placeholders[1].text_frame
            for item in element.children or []:
                if item.type == ElementType.LIST_ITEM:
                    p = text_frame.add_paragraph()
                    p.text = item.content
                    p.level = 1
