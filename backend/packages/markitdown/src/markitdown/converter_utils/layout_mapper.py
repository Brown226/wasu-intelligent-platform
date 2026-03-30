from typing import List, Dict, Any, Optional
from dataclasses import dataclass
from pptx import Presentation
from pptx.util import Pt, Inches
from pptx.enum.text import PP_ALIGN

from .template_parser import TemplateParser, SlideLayoutInfo, TemplateInfo


@dataclass
class ContentMapping:
    """内容映射信息"""
    markdown_element: Dict[str, Any]
    slide_index: int
    shape_index: int
    mapping_type: str


@dataclass
class SlideMapping:
    """幻灯片映射信息"""
    slide_index: int
    layout_name: str
    title: str
    content: List[Dict[str, Any]]
    overflow: Optional['SlideMapping'] = None


class LayoutMapper:
    """布局映射器"""

    def __init__(self, template_path: str):
        self.template_path = template_path
        self.template_parser = TemplateParser(template_path)
        self.template_info: Optional[TemplateInfo] = None
        self.presentation: Optional[Presentation] = None

    def load_template(self) -> TemplateInfo:
        """
        加载模板并解析

        Returns:
        - TemplateInfo: 模板信息
        """
        self.presentation = Presentation(self.template_path)
        self.template_info = self.template_parser.parse()
        return self.template_info

    def map_markdown_to_template(self, markdown_elements: List[Dict[str, Any]]) -> List[SlideMapping]:
        """
        将Markdown元素映射到模板

        Parameters:
        - markdown_elements: Markdown元素列表

        Returns:
        - List[SlideMapping]: 幻灯片映射列表
        """
        if not self.template_info:
            self.load_template()

        mappings = []
        current_slide_index = 1

        for element in markdown_elements:
            if element.get('type') == 'heading':
                level = element.get('level', 1)

                if level == 1:
                    mapping = self._create_title_slide_mapping(element, current_slide_index)
                    if mapping:
                        mappings.append(mapping)
                        current_slide_index += 1
                else:
                    mapping = self._create_content_slide_mapping(element, current_slide_index)
                    if mapping:
                        mappings.append(mapping)
                        current_slide_index += 1

            elif element.get('type') == 'paragraph':
                mapping = self._create_content_slide_mapping(element, current_slide_index)
                if mapping:
                    mappings.append(mapping)
                    current_slide_index += 1

            elif element.get('type') == 'list':
                mapping = self._create_list_slide_mapping(element, current_slide_index)
                if mapping:
                    mappings.append(mapping)
                    current_slide_index += 1

            elif element.get('type') == 'table':
                mapping = self._create_table_slide_mapping(element, current_slide_index)
                if mapping:
                    mappings.append(mapping)
                    current_slide_index += 1

            elif element.get('type') == 'code_block':
                mapping = self._create_code_slide_mapping(element, current_slide_index)
                if mapping:
                    mappings.append(mapping)
                    current_slide_index += 1

        return mappings

    def _create_title_slide_mapping(self, element: Dict[str, Any], slide_index: int) -> Optional[SlideMapping]:
        """
        创建标题幻灯片映射

        Parameters:
        - element: Markdown元素
        - slide_index: 幻灯片索引

        Returns:
        - Optional[SlideMapping]: 幻灯片映射
        """
        title_slide = self.template_parser.get_title_slide()
        if not title_slide:
            return None

        return SlideMapping(
            slide_index=slide_index,
            layout_name=title_slide.layout_name,
            title=element.get('content', ''),
            content=[element]
        )

    def _create_content_slide_mapping(self, element: Dict[str, Any], slide_index: int) -> Optional[SlideMapping]:
        """
        创建内容幻灯片映射

        Parameters:
        - element: Markdown元素
        - slide_index: 幻灯片索引

        Returns:
        - Optional[SlideMapping]: 幻灯片映射
        """
        content_slides = self.template_parser.get_content_slides()
        if not content_slides:
            return None

        layout_name = content_slides[0].layout_name
        title = element.get('content', '') if element.get('type') == 'heading' else ''

        return SlideMapping(
            slide_index=slide_index,
            layout_name=layout_name,
            title=title,
            content=[element]
        )

    def _create_list_slide_mapping(self, element: Dict[str, Any], slide_index: int) -> Optional[SlideMapping]:
        """
        创建列表幻灯片映射

        Parameters:
        - element: Markdown元素
        - slide_index: 幻灯片索引

        Returns:
        - Optional[SlideMapping]: 幻灯片映射
        """
        content_slides = self.template_parser.get_content_slides()
        if not content_slides:
            return None

        layout_name = content_slides[0].layout_name
        title = element.get('content', '')

        return SlideMapping(
            slide_index=slide_index,
            layout_name=layout_name,
            title=title,
            content=[element]
        )

    def _create_table_slide_mapping(self, element: Dict[str, Any], slide_index: int) -> Optional[SlideMapping]:
        """
        创建表格幻灯片映射

        Parameters:
        - element: Markdown元素
        - slide_index: 幻灯片索引

        Returns:
        - Optional[SlideMapping]: 幻灯片映射
        """
        content_slides = self.template_parser.get_content_slides()
        if not content_slides:
            return None

        layout_name = content_slides[0].layout_name
        title = element.get('content', '')

        return SlideMapping(
            slide_index=slide_index,
            layout_name=layout_name,
            title=title,
            content=[element]
        )

    def _create_code_slide_mapping(self, element: Dict[str, Any], slide_index: int) -> Optional[SlideMapping]:
        """
        创建代码幻灯片映射

        Parameters:
        - element: Markdown元素元素
        - slide_index: 幻灯片索引

        Returns:
        - Optional[SlideMapping]: 幻灯片映射
        """
        content_slides = self.template_parser.get_content_slides()
        if not content_slides:
            return None

        layout_name = content_slides[0].layout_name
        title = element.get('content', '')

        return SlideMapping(
            slide_index=slide_index,
            layout_name=layout_name,
            title=title,
            content=[element]
        )

    def get_available_layouts(self) -> List[str]:
        """
        获取可用的布局列表

        Returns:
        - List[str]: 布局名称列表
        """
        if not self.template_info:
            self.load_template()

        return self.template_info.layouts

    def get_layout_for_element(self, element: Dict[str, Any]) -> str:
        """
        根据元素类型获取合适的布局（基于语义的智能选择）

        Parameters:
        - element: Markdown元素

        Returns:
        - str: 布局名称
        """
        element_type = element.get('type')

        if element_type == 'heading':
            level = element.get('level', 1)
            if level == 1:
                title_slide = self.template_parser.get_title_slide()
                if title_slide:
                    return title_slide.layout_name
            elif level == 2:
                for layout_name in self.template_info.layouts:
                    if 'section' in layout_name.lower() or 'subtitle' in layout_name.lower():
                        return layout_name

        elif element_type == 'list':
            for layout_name in self.template_info.layouts:
                if 'list' in layout_name.lower() or 'bullet' in layout_name.lower():
                    return layout_name

        elif element_type == 'table':
            for layout_name in self.template_info.layouts:
                if 'table' in layout_name.lower() or 'grid' in layout_name.lower():
                    return layout_name

        elif element_type == 'code_block':
            for layout_name in self.template_info.layouts:
                if 'code' in layout_name.lower() or 'blank' in layout_name.lower():
                    return layout_name

        content_slides = self.template_parser.get_content_slides()
        if content_slides:
            return content_slides[0].layout_name

        return ''

    def estimate_content_fit(self, text: str, slide_index: int) -> bool:
        """
        估算内容是否适合指定幻灯片

        Parameters:
        - text: 要检查的文本
        - slide_index: 幻灯片索引

        Returns:
        - bool: 是否适合
        """
        if not self.presentation:
            self.load_template()

        if slide_index < 1 or slide_index > len(self.presentation.slides):
            return False

        slide = self.presentation.slides[slide_index - 1]

        for shape in slide.shapes:
            if shape.has_text_frame:
                text_frame = shape.text_frame
                max_chars = self._estimate_max_chars(text_frame)
                if len(text) <= max_chars:
                    return True

        return False

    def _estimate_max_chars(self, text_frame) -> int:
        """
        估算文本框可容纳的最大字符数

        Parameters:
        - text_frame: pptx text_frame对象

        Returns:
        - int: 最大字符数
        """
        width = text_frame.width
        height = text_frame.height

        avg_char_width = Pt(10)
        avg_char_height = Pt(14)

        max_chars_per_line = int(width / avg_char_width)
        max_lines = int(height / avg_char_height)

        return max_chars_per_line * max_lines

    def split_content_across_slides(self, content: str, start_slide_index: int) -> List[Dict[str, Any]]:
        """
        将内容分割到多个幻灯片

        Parameters:
        - content: 要分割的内容
        - start_slide_index: 起始幻灯片索引

        Returns:
        - List[Dict[str, Any]]: 幻灯片内容列表
        """
        slides_content = []
        paragraphs = content.split('\n\n')

        current_content = []
        current_length = 0
        slide_index = start_slide_index

        for paragraph in paragraphs:
            if not paragraph.strip():
                continue

            if self.estimate_content_fit('\n\n'.join(current_content + [paragraph]), slide_index):
                current_content.append(paragraph)
                current_length += len(paragraph)
            else:
                if current_content:
                    slides_content.append({
                        'slide_index': slide_index,
                        'content': '\n\n'.join(current_content)
                    })
                    slide_index += 1

                current_content = [paragraph]
                current_length = len(paragraph)

        if current_content:
            slides_content.append({
                'slide_index': slide_index,
                'content': '\n\n'.join(current_content)
            })

        return slides_content
