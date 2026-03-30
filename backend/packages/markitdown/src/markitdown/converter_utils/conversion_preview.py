"""
转换预览工具
提供Markdown到PPT转换的预览功能，允许用户在生成最终PPT之前查看转换效果
"""

from typing import Dict, List, Any, Optional
from dataclasses import dataclass
import json
from pathlib import Path


@dataclass
class SlidePreview:
    """幻灯片预览信息"""
    slide_index: int
    layout_name: str
    title: Optional[str]
    content: List[str]
    placeholders: Dict[str, str]
    content_source: Optional[str] = None


@dataclass
class ConversionPreview:
    """转换预览结果"""
    total_slides: int
    slides: List[SlidePreview]
    warnings: List[str]
    errors: List[str]
    metadata: Dict[str, Any]


class ConversionPreviewGenerator:
    """转换预览生成器"""

    def __init__(self, template_parser, markdown_elements: List[Dict[str, Any]]):
        """
        初始化预览生成器

        Parameters:
        - template_parser: TemplateParser实例
        - markdown_elements: Markdown元素列表
        """
        self.template_parser = template_parser
        self.markdown_elements = markdown_elements
        self.template_info = template_parser.parse()

    def generate_preview(self) -> ConversionPreview:
        """
        生成转换预览

        Returns:
        - ConversionPreview: 预览结果
        """
        preview = ConversionPreview(
            total_slides=0,
            slides=[],
            warnings=[],
            errors=[],
            metadata={}
        )

        try:
            # 提取文档标题
            title = self._extract_title()
            preview.metadata['title'] = title

            # 生成标题幻灯片预览
            title_slide_preview = self._generate_title_slide_preview(title)
            if title_slide_preview:
                preview.slides.append(title_slide_preview)

            # 生成内容幻灯片预览
            content_previews = self._generate_content_slides_preview()
            preview.slides.extend(content_previews)

            preview.total_slides = len(preview.slides)

            # 检查是否有未映射的内容
            self._check_unmapped_content(preview)

            # 验证模板完整性
            self._validate_template_completeness(preview)

        except Exception as e:
            preview.errors.append(f"生成预览失败: {str(e)}")

        return preview

    def _extract_title(self) -> Optional[str]:
        """
        从Markdown元素中提取标题

        Returns:
        - Optional[str]: 标题文本
        """
        for element in self.markdown_elements:
            if element.get('type') == 'heading' and element.get('level') == 1:
                return element.get('content')
        return None

    def _generate_title_slide_preview(self, title: Optional[str]) -> Optional[SlidePreview]:
        """
        生成标题幻灯片预览

        Parameters:
        - title: 文档标题

        Returns:
        - Optional[SlidePreview]: 标题幻灯片预览
        """
        title_slide = self.template_parser.get_title_slide()
        if not title_slide:
            return None

        placeholders = {}
        if title:
            placeholders['title'] = title
            placeholders['TITLE'] = title
            placeholders['main_title'] = title
            placeholders['MAIN_TITLE'] = title

        # 查找副标题
        subtitle = self._extract_subtitle()
        if subtitle:
            placeholders['subtitle'] = subtitle
            placeholders['SUBTITLE'] = subtitle

        # 查找日期
        date = self._extract_date()
        if date:
            placeholders['date'] = date
            placeholders['DATE'] = date

        return SlidePreview(
            slide_index=1,
            layout_name=title_slide.layout_name,
            title=title or "未命名标题",
            content=[subtitle] if subtitle else [],
            placeholders=placeholders,
            content_source="title_slide"
        )

    def _extract_subtitle(self) -> Optional[str]:
        """
        提取副标题

        Returns:
        - Optional[str]: 副标题文本
        """
        for element in self.markdown_elements:
            if element.get('type') == 'heading' and element.get('level') == 2:
                return element.get('content')
        return None

    def _extract_date(self) -> Optional[str]:
        """
        提取日期

        Returns:
        - Optional[str]: 日期文本
        """
        for element in self.markdown_elements:
            if element.get('type') == 'paragraph':
                content = element.get('content', '')
                if self._is_date(content):
                    return content
        return None

    def _is_date(self, text: str) -> bool:
        """
        检查文本是否为日期

        Parameters:
        - text: 文本内容

        Returns:
        - bool: 是否为日期
        """
        date_patterns = [
            r'\d{4}年\d{1,2}月\d{1,2}日',
            r'\d{4}-\d{1,2}-\d{1,2}',
            r'\d{1,2}/\d{1,2}/\d{4}'
        ]
        import re
        for pattern in date_patterns:
            if re.search(pattern, text):
                return True
        return False

    def _generate_content_slides_preview(self) -> List[SlidePreview]:
        """
        生成内容幻灯片预览

        Returns:
        - List[SlidePreview]: 内容幻灯片预览列表
        """
        previews = []
        content_slides = self.template_parser.get_content_slides()

        if not content_slides:
            return previews

        slide_index = 2
        current_content = []
        current_title = None
        current_placeholders = {}

        for element in self.markdown_elements:
            element_type = element.get('type')

            # 处理标题元素
            if element_type == 'heading':
                if current_content or current_title:
                    # 保存当前幻灯片
                    preview = self._create_content_slide_preview(
                        slide_index,
                        content_slides[0].layout_name,
                        current_title,
                        current_content,
                        current_placeholders
                    )
                    previews.append(preview)
                    slide_index += 1

                    # 重置
                    current_content = []
                    current_placeholders = {}

                current_title = element.get('content')

            # 处理段落和列表
            elif element_type in ['paragraph', 'list']:
                content_text = self._format_element_content(element)
                current_content.append(content_text)

                # 更新占位符
                if element_type == 'paragraph':
                    if 'content' not in current_placeholders:
                        current_placeholders['content'] = content_text
                    else:
                        current_placeholders['content'] += '\n\n' + content_text
                elif element_type == 'list':
                    if 'list_content' not in current_placeholders:
                        current_placeholders['list_content'] = content_text
                    else:
                        current_placeholders['list_content'] += '\n\n' + content_text

        # 保存最后一个幻灯片
        if current_content or current_title:
            preview = self._create_content_slide_preview(
                slide_index,
                content_slides[0].layout_name,
                current_title,
                current_content,
                current_placeholders
            )
            previews.append(preview)

        return previews

    def _format_element_content(self, element: Dict[str, Any]) -> str:
        """
        格式化元素内容

        Parameters:
        - element: Markdown元素

        Returns:
        - str: 格式化后的内容
        """
        element_type = element.get('type')

        if element_type == 'paragraph':
            return element.get('content', '')

        elif element_type == 'list':
            items = element.get('items', [])
            return '\n'.join([f'• {item}' for item in items])

        elif element_type == 'code_block':
            return f'```\n{element.get("content", "")}\n```'

        return element.get('content', '')

    def _create_content_slide_preview(
        self,
        slide_index: int,
        layout_name: str,
        title: Optional[str],
        content: List[str],
        placeholders: Dict[str, str]
    ) -> SlidePreview:
        """
        创建内容幻灯片预览

        Parameters:
        - slide_index: 幻灯片索引
        - layout_name: 布局名称
        - title: 标题
        - content: 内容列表
        - placeholders: 占位符映射

        Returns:
        - SlidePreview: 幻灯片预览
        """
        return SlidePreview(
            slide_index=slide_index,
            layout_name=layout_name,
            title=title or "未命名",
            content=content,
            placeholders=placeholders,
            content_source="content_slide"
        )

    def _check_unmapped_content(self, preview: ConversionPreview):
        """
        检查是否有未映射的内容

        Parameters:
        - preview: 预览结果
        """
        # 检查是否有未使用的Markdown元素
        mapped_elements = set()
        for slide in preview.slides:
            for content in slide.content:
                for element in self.markdown_elements:
                    if element.get('content') in content:
                        mapped_elements.add(id(element))

        unmapped_count = len(self.markdown_elements) - len(mapped_elements)
        if unmapped_count > 0:
            preview.warnings.append(f"有 {unmapped_count} 个Markdown元素可能未被正确映射到幻灯片")

    def _validate_template_completeness(self, preview: ConversionPreview):
        """
        验证模板完整性

        Parameters:
        - preview: 预览结果
        """
        # 检查是否有标题幻灯片
        title_slide = self.template_parser.get_title_slide()
        if not title_slide:
            preview.warnings.append("模板缺少标题幻灯片布局")

        # 检查是否有内容幻灯片
        content_slides = self.template_parser.get_content_slides()
        if not content_slides:
            preview.warnings.append("模板缺少内容幻灯片布局")

        # 检查占位符数量
        if not self.template_info.all_placeholders:
            preview.warnings.append("模板中未找到任何占位符，内容替换可能不准确")

    def export_preview_to_json(self, preview: ConversionPreview, output_path: str):
        """
        将预览导出为JSON文件

        Parameters:
        - preview: 预览结果
        - output_path: 输出文件路径
        """
        preview_dict = {
            'total_slides': preview.total_slides,
            'slides': [
                {
                    'slide_index': slide.slide_index,
                    'layout_name': slide.layout_name,
                    'title': slide.title,
                    'content': slide.content,
                    'placeholders': slide.placeholders,
                    'content_source': slide.content_source
                }
                for slide in preview.slides
            ],
            'warnings': preview.warnings,
            'errors': preview.errors,
            'metadata': preview.metadata
        }

        with open(output_path, 'w', encoding='utf-8') as f:
            json.dump(preview_dict, f, ensure_ascii=False, indent=2)

    def print_preview(self, preview: ConversionPreview):
        """
        打印预览信息

        Parameters:
        - preview: 预览结果
        """
        print("=" * 80)
        print("转换预览")
        print("=" * 80)
        print()

        print(f"总幻灯片数: {preview.total_slides}")
        print()

        for slide in preview.slides:
            print(f"幻灯片 #{slide.slide_index}")
            print(f"  布局: {slide.layout_name}")
            print(f"  标题: {slide.title}")
            print(f"  内容来源: {slide.content_source}")
            print(f"  内容预览:")
            for content in slide.content[:3]:
                preview_text = content[:60] + "..." if len(content) > 60 else content
                print(f"    - {preview_text}")
            if len(slide.content) > 3:
                print(f"    ... (还有 {len(slide.content) - 3} 项)")
            print(f"  占位符映射:")
            for key, value in slide.placeholders.items():
                preview_value = value[:40] + "..." if len(value) > 40 else value
                print(f"    {key}: {preview_value}")
            print()

        if preview.warnings:
            print("警告:")
            for warning in preview.warnings:
                print(f"  - {warning}")
            print()

        if preview.errors:
            print("错误:")
            for error in preview.errors:
                print(f"  - {error}")
            print()

        print("=" * 80)
