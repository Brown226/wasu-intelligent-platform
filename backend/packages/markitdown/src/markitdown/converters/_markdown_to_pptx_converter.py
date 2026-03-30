from typing import Any, BinaryIO
from io import BytesIO
from pptx.util import Pt, Inches
from pptx.enum.text import PP_ALIGN

from .._reverse_converter import ReverseDocumentConverter, ReverseConverterResult
from .._stream_info import StreamInfo
from ..converter_utils import (
    SlideCompositor,
    Page,
    FrontMatterParser,
    LayoutParser,
)


class MarkdownToPptxConverter(ReverseDocumentConverter):
    """Converter for Markdown to PowerPoint (.pptx) format."""

    def __init__(self):
        pass

    def accepts(
        self,
        file_stream: BinaryIO,
        stream_info: StreamInfo,
        output_format: str,
        **kwargs: Any,
    ) -> bool:
        """
        Check if the converter can handle the conversion.

        Parameters:
        - file_stream: The file-like object to convert (Markdown).
        - stream_info: The StreamInfo object containing metadata about the file.
        - output_format: The desired output format.
        - kwargs: Additional keyword arguments.

        Returns:
        - bool: True if the converter can handle the conversion.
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
        Convert Markdown to PowerPoint (.pptx) format.

        Parameters:
        - file_stream: The file-like object to convert (Markdown).
        - stream_info: The StreamInfo object containing metadata about the file.
        - output_format: The desired output format.
        - kwargs: Additional keyword arguments.

        Returns:
        - ReverseConverterResult: The result of the conversion.
        """
        try:
            from pptx import Presentation
            from pptx.util import Pt, Inches
            from pptx.enum.text import PP_ALIGN
        except ImportError:
            raise ImportError(
                "python-pptx is required for Markdown to PowerPoint conversion. "
                "Install it with: pip install python-pptx"
            )

        markdown_content = file_stream.read().decode('utf-8')
        pages = SlideCompositor.composite(markdown_content)

        prs = Presentation()
        prs.slide_width = Inches(10)
        prs.slide_height = Inches(7.5)

        for page in pages:
            self._process_page(prs, page)

        output_stream = BytesIO()
        prs.save(output_stream)
        output_stream.seek(0)

        title = self._get_document_title(markdown_content)
        return ReverseConverterResult(
            output_stream=output_stream,
            output_format='pptx',
            title=title or stream_info.filename
        )

    def _process_page(self, prs, page: Page):
        """
        Process a page and add it to the presentation.

        Parameters:
        - prs: python-pptx Presentation object.
        - page: The Page object to process.
        """
        title = SlideCompositor.extract_title(page)
        content_lines = SlideCompositor.extract_content(page)

        if title:
            slide_layout = prs.slide_layouts[1]
        else:
            slide_layout = prs.slide_layouts[5]

        slide = prs.slides.add_slide(slide_layout)

        if title:
            title_shape = slide.shapes.title
            title_shape.text = title
            title_para = title_shape.text_frame.paragraphs[0]
            title_para.font.size = Pt(36)
            title_para.font.bold = True
            title_para.alignment = PP_ALIGN.CENTER

        self._add_content_to_slide(slide, content_lines, page.metadata)

    def _add_content_to_slide(self, slide, content_lines: list, metadata: dict):
        """
        Add content lines to a slide.

        Parameters:
        - slide: python-pptx Slide object.
        - content_lines: List of content lines.
        - metadata: Page metadata.
        """
        if not content_lines:
            return

        left = Inches(1)
        top = Inches(1.5)
        width = Inches(8)
        height = Inches(5)

        text_box = slide.shapes.add_textbox(left, top, width, height)
        text_frame = text_box.text_frame
        text_frame.word_wrap = True

        p = text_frame.paragraphs[0]
        p.font.size = Pt(18)
        p.font.name = '宋体'

        for line in content_lines:
            if line.strip():
                if p.text:
                    p = text_frame.add_paragraph()
                    p.font.size = Pt(18)
                    p.font.name = '宋体'
                    p.space_after = Pt(6)

                self._process_line(p, line)

    def _process_line(self, paragraph, line: str):
        """
        Process a line and add it to a paragraph.

        Parameters:
        - paragraph: python-pptx Paragraph object.
        - line: The line to process.
        """
        stripped = line.strip()

        if stripped.startswith(('-', '*', '+')):
            bullet_text = stripped[1:].strip()
            paragraph.text = bullet_text
            paragraph.level = 0
        elif stripped.startswith('  ') and (stripped[2:].startswith(('-', '*', '+'))):
            bullet_text = stripped[3:].strip()
            paragraph.text = bullet_text
            paragraph.level = 1
        elif stripped.startswith('```'):
            paragraph.text = f"[Code Block: {stripped[3:].strip() or 'text'}]"
            paragraph.font.italic = True
        elif stripped.startswith('>'):
            quote_text = stripped[1:].strip()
            paragraph.text = quote_text
            paragraph.font.italic = True
        elif stripped.startswith('!['):
            alt_text = stripped[2:].split(']')[0] if ']' in stripped else 'Image'
            paragraph.text = f"[Image: {alt_text}]"
            paragraph.font.italic = True
        else:
            paragraph.text = stripped

    def _get_document_title(self, markdown_content: str) -> str:
        """
        Get the document title from Markdown content.

        Parameters:
        - markdown_content: The Markdown content.

        Returns:
        - The document title.
        """
        lines = markdown_content.split('\n')
        for line in lines:
            stripped = line.strip()
            if stripped.startswith('# '):
                return stripped[2:].strip()
        return ''
