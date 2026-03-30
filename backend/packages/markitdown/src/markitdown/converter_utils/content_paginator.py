from typing import List, Dict, Any, Optional
from dataclasses import dataclass
from pptx import Presentation
from pptx.util import Pt, Inches
from pptx.enum.text import PP_ALIGN


@dataclass
class ContentPage:
    """内容页"""
    content: str
    estimated_chars: int
    requires_new_slide: bool = False


@dataclass
class OverflowInfo:
    """溢出信息"""
    original_content: str
    fitted_content: str
    overflow_content: str
    requires_new_slide: bool


class ContentPaginator:
    """内容分页器"""

    def __init__(self, presentation: Presentation):
        self.presentation = presentation
        self.max_chars_per_slide = 500
        self.max_lines_per_slide = 15

    def paginate_content(self, content: str, start_slide_index: int = 1) -> List[ContentPage]:
        """
        将内容分页

        Parameters:
        - content: 要分页的内容
        - start_slide_index: 起始幻灯片索引

        Returns:
        - List[ContentPage]: 内容页列表
        """
        pages = []
        paragraphs = self._split_into_paragraphs(content)

        current_page = ContentPage(content='', estimated_chars=0)
        slide_index = start_slide_index

        for paragraph in paragraphs:
            if not paragraph.strip():
                continue

            estimated_chars = len(paragraph)

            if self._will_fit_on_slide(current_page.content, paragraph, slide_index):
                if current_page.content:
                    current_page.content += '\n\n' + paragraph
                else:
                    current_page.content = paragraph
                current_page.estimated_chars += estimated_chars
            else:
                if current_page.content:
                    pages.append(current_page)
                    slide_index += 1

                current_page = ContentPage(
                    content=paragraph,
                    estimated_chars=estimated_chars
                )

        if current_page.content:
            pages.append(current_page)

        return pages

    def _split_into_paragraphs(self, content: str) -> List[str]:
        """
        将内容分割成段落

        Parameters:
        - content: 要分割的内容

        Returns:
        - List[str]: 段落列表
        """
        paragraphs = content.split('\n\n')
        return [p.strip() for p in paragraphs if p.strip()]

    def _will_fit_on_slide(self, current_content: str, new_paragraph: str, slide_index: int) -> bool:
        """
        检查新段落是否适合当前幻灯片

        Parameters:
        - current_content: 当前内容
        - new_paragraph: 新段落
        - slide_index: 幻灯片索引

        Returns:
        - bool: 是否适合
        """
        if not current_content:
            return True

        combined_content = current_content + '\n\n' + new_paragraph
        total_chars = len(combined_content)

        if total_chars > self.max_chars_per_slide:
            return False

        if slide_index > len(self.presentation.slides):
            return True

        slide = self.presentation.slides[slide_index - 1]
        estimated_lines = self._estimate_lines(combined_content, slide)

        return estimated_lines <= self.max_lines_per_slide

    def _estimate_lines(self, content: str, slide) -> int:
        """
        估算内容在幻灯片上的行数

        Parameters:
        - content: 内容
        - slide: 幻灯片对象

        Returns:
        - int: 估算的行数
        """
        paragraphs = content.split('\n\n')
        total_lines = 0

        for paragraph in paragraphs:
            lines = paragraph.split('\n')
            total_lines += len(lines)

        return total_lines

    def handle_overflow(self, content: str, slide_index: int) -> OverflowInfo:
        """
        处理内容溢出

        Parameters:
        - content: 内容
        - slide_index: 幻灯片索引

        Returns:
        - OverflowInfo: 溢出信息
        """
        if slide_index > len(self.presentation.slides):
            return OverflowInfo(
                original_content=content,
                fitted_content=content,
                overflow_content='',
                requires_new_slide=False
            )

        slide = self.presentation.slides[slide_index - 1]
        max_chars = self._get_max_chars_for_slide(slide)

        if len(content) <= max_chars:
            return OverflowInfo(
                original_content=content,
                fitted_content=content,
                overflow_content='',
                requires_new_slide=False
            )

        paragraphs = content.split('\n\n')
        fitted_paragraphs = []
        overflow_paragraphs = []
        current_length = 0

        for paragraph in paragraphs:
            if current_length + len(paragraph) <= max_chars:
                fitted_paragraphs.append(paragraph)
                current_length += len(paragraph)
            else:
                overflow_paragraphs.append(paragraph)

        fitted_content = '\n\n'.join(fitted_paragraphs)
        overflow_content = '\n\n'.join(overflow_paragraphs)

        return OverflowInfo(
            original_content=content,
            fitted_content=fitted_content,
            overflow_content=overflow_content,
            requires_new_slide=bool(overflow_content)
        )

    def _get_max_chars_for_slide(self, slide) -> int:
        """
        获取幻灯片可容纳的最大字符数

        Parameters:
        - slide: 幻灯片对象

        Returns:
        - int: 最大字符数
        """
        max_chars = 0

        for shape in slide.shapes:
            if shape.has_text_frame:
                text_frame = shape.text_frame
                width = shape.width
                height = shape.height

                avg_char_width = Pt(10)
                avg_char_height = Pt(14)

                max_chars_per_line = int(width / avg_char_width)
                max_lines = int(height / avg_char_height)

                slide_max_chars = max_chars_per_line * max_lines
                if slide_max_chars > max_chars:
                    max_chars = slide_max_chars

        return max_chars if max_chars > 0 else self.max_chars_per_slide

    def split_long_content(self, content: str, max_chars: Optional[int] = None) -> List[str]:
        """
        分割长内容

        Parameters:
        - content: 要分割的内容
        - max_chars: 最大字符数，如果为None则使用默认值

        Returns:
        - List[str]: 分割后的内容列表
        """
        if max_chars is None:
            max_chars = self.max_chars_per_slide

        if len(content) <= max_chars:
            return [content]

        parts = []
        paragraphs = content.split('\n\n')

        current_part = []
        current_length = 0

        for paragraph in paragraphs:
            if current_length + len(paragraph) <= max_chars:
                current_part.append(paragraph)
                current_length += len(paragraph)
            else:
                if current_part:
                    parts.append('\n\n'.join(current_part))

                if len(paragraph) > max_chars:
                    sentences = self._split_into_sentences(paragraph)
                    current_part = []
                    current_length = 0

                    for sentence in sentences:
                        if current_length + len(sentence) <= max_chars:
                            current_part.append(sentence)
                            current_length += len(sentence)
                        else:
                            if current_part:
                                parts.append(' '.join(current_part))
                            current_part = [sentence]
                            current_length = len(sentence)
                else:
                    current_part = [paragraph]
                    current_length = len(paragraph)

        if current_part:
            parts.append('\n\n'.join(current_part))

        return parts

    def _split_into_sentences(self, text: str) -> List[str]:
        """
        将文本分割成句子

        Parameters:
        - text: 要分割的文本

        Returns:
        - List[str]: 句子列表
        """
        import re
        sentences = re.split(r'([。！？.!?])', text)

        result = []
        for i in range(0, len(sentences) - 1, 2):
            sentence = sentences[i] + sentences[i + 1]
            result.append(sentence)

        if len(sentences) % 2 == 1:
            result.append(sentences[-1])

        return [s.strip() for s in result if s.strip()]

    def add_overflow_slides(self, presentation: Presentation, overflow_content: str, layout_name: str) -> int:
        """
        为溢出内容添加新幻灯片

        Parameters:
        - presentation: 演示文稿对象
        - overflow_content: 溢出内容
        - layout_name: 布局名称

        Returns:
        - int: 添加的幻灯片数量
        """
        pages = self.paginate_content(overflow_content)

        for page in pages:
            slide_layout = self._find_layout(presentation, layout_name)
            if slide_layout:
                presentation.slides.add_slide(slide_layout)

        return len(pages)

    def _find_layout(self, presentation: Presentation, layout_name: str):
        """
        查找指定名称的布局

        Parameters:
        - presentation: 演示文稿对象
        - layout_name: 布局名称

        Returns:
        - 布局对象，如果找不到则返回None
        """
        for master in presentation.slide_masters:
            for layout in master.slide_layouts:
                if layout.name == layout_name:
                    return layout

        return None
