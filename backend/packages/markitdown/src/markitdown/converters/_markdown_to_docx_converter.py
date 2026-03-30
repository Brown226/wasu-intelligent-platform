from typing import Any, BinaryIO
from io import BytesIO
import re
from docx.shared import Pt, RGBColor
from docx.oxml import parse_xml
from docx.oxml.ns import qn

from .._reverse_converter import ReverseDocumentConverter, ReverseConverterResult
from .._stream_info import StreamInfo
from ..converter_utils import (
    MarkdownParser,
    MarkdownElement,
    ElementType,
    HeaderNumbering,
    WordStyleManager,
    MarkdownTableParser,
    ParagraphFormatter,
)


class MarkdownToDocxConverter(ReverseDocumentConverter):
    """Converter for Markdown to Word (.docx) format."""

    def __init__(self):
        self.parser = MarkdownParser()
        self.header_numbering = HeaderNumbering()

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
        return output_format.lower() == 'docx' and (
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
        Convert Markdown to Word (.docx) format.

        Parameters:
        - file_stream: The file-like object to convert (Markdown).
        - stream_info: The StreamInfo object containing metadata about the file.
        - output_format: The desired output format.
        - kwargs: Additional keyword arguments.

        Returns:
        - ReverseConverterResult: The result of the conversion.
        """
        try:
            from docx import Document
            from docx.shared import Pt, RGBColor
            from docx.oxml.ns import qn
        except ImportError:
            raise ImportError(
                "python-docx is required for Markdown to Word conversion. "
                "Install it with: pip install python-docx"
            )

        markdown_content = file_stream.read().decode('utf-8')
        elements = self.parser.parse(markdown_content)

        doc = Document()

        title = self.parser.get_document_title(markdown_content)
        if title:
            title_para = doc.add_paragraph()
            title_run = title_para.add_run(title)
            title_run.font.size = Pt(24)
            title_run.font.bold = True
            title_run.font.name = '宋体'
            title_run._element.rPr.rFonts.set(qn('w:eastAsia'), '宋体')
            title_para.alignment = 1

        self.header_numbering.reset()

        for element in elements:
            self._process_element(doc, element)

        output_stream = BytesIO()
        doc.save(output_stream)
        output_stream.seek(0)

        return ReverseConverterResult(
            output_stream=output_stream,
            output_format='docx',
            title=title or stream_info.filename
        )

    def _process_element(self, doc, element: MarkdownElement):
        """
        Process a Markdown element and add it to the document.

        Parameters:
        - doc: python-docx Document object.
        - element: The MarkdownElement to process.
        """
        if element.type == ElementType.HEADING:
            self._process_heading(doc, element)
        elif element.type == ElementType.PARAGRAPH:
            self._process_paragraph(doc, element)
        elif element.type == ElementType.LIST:
            self._process_list(doc, element)
        elif element.type == ElementType.CODE_BLOCK:
            self._process_code_block(doc, element)
        elif element.type == ElementType.BLOCKQUOTE:
            self._process_blockquote(doc, element)
        elif element.type == ElementType.TABLE:
            self._process_table(doc, element)
        elif element.type == ElementType.HORIZONTAL_RULE:
            self._process_horizontal_rule(doc, element)
        elif element.type == ElementType.DIVIDER:
            pass

    def _process_heading(self, doc, element: MarkdownElement):
        """
        Process a heading element.

        Parameters:
        - doc: python-docx Document object.
        - element: The heading MarkdownElement.
        """
        level = element.level or 1
        number = self.header_numbering.enter_level(level)
        heading_text = f"{number} {element.content}" if number else element.content

        heading = doc.add_heading(heading_text, level=level)

        style = self._get_heading_style(level)
        if heading.runs:
            run = heading.runs[0]
            if "font_size" in style:
                run.font.size = Pt(style["font_size"])
            if "font_name" in style:
                run.font.name = style["font_name"]
                run._element.rPr.rFonts.set(qn('w:eastAsia'), style["font_name"])
            if "bold" in style:
                run.font.bold = style["bold"]
            if "color" in style:
                run.font.color.rgb = RGBColor.from_string(style["color"])

    def _process_paragraph(self, doc, element: MarkdownElement):
        """
        Process a paragraph element.

        Parameters:
        - doc: python-docx Document object.
        - element: The paragraph MarkdownElement.
        """
        para = doc.add_paragraph()
        self._add_formatted_text(para, element.content)

    def _process_list(self, doc, element: MarkdownElement):
        """
        Process a list element.

        Parameters:
        - doc: python-docx Document object.
        - element: The list MarkdownElement.
        """
        for item in element.children or []:
            if item.type == ElementType.LIST_ITEM:
                is_ordered = item.attributes.get('is_ordered', False)
                if is_ordered:
                    para = doc.add_paragraph(item.content, style='List Number')
                else:
                    para = doc.add_paragraph(item.content, style='List Bullet')

    def _process_code_block(self, doc, element: MarkdownElement):
        """
        Process a code block element.

        Parameters:
        - doc: python-docx Document object.
        - element: The code block MarkdownElement.
        """
        para = doc.add_paragraph()
        run = para.add_run(element.content)
        run.font.name = 'Courier New'
        run.font.size = Pt(10)
        para.paragraph_format.left_indent = Pt(36)

    def _process_blockquote(self, doc, element: MarkdownElement):
        """
        Process a blockquote element.

        Parameters:
        - doc: python-docx Document object.
        - element: The blockquote MarkdownElement.
        """
        para = doc.add_paragraph(element.content)
        para.paragraph_format.left_indent = Pt(36)
        para.paragraph_format.right_indent = Pt(36)
        if para.runs:
            para.runs[0].font.italic = True

    def _process_table(self, doc, element: MarkdownElement):
        """
        Process a table element.

        Parameters:
        - doc: python-docx Document object.
        - element: The table MarkdownElement.
        """
        rows = element.attributes.get('rows', [])
        if not rows:
            return

        table = doc.add_table(rows=len(rows), cols=len(rows[0]))
        table.style = 'Light Grid Accent 1'

        for i, row_data in enumerate(rows):
            row = table.rows[i]
            for j, cell_data in enumerate(row_data):
                cell = row.cells[j]
                cell.text = cell_data

                if i == 0:
                    for paragraph in cell.paragraphs:
                        for run in paragraph.runs:
                            run.font.bold = True

    def _process_horizontal_rule(self, doc, element: MarkdownElement):
        """
        Process a horizontal rule element.

        Parameters:
        - doc: python-docx Document object.
        - element: The horizontal rule MarkdownElement.
        """
        para = doc.add_paragraph()
        para.paragraph_format.space_before = Pt(6)
        para.paragraph_format.space_after = Pt(6)

    def _add_formatted_text(self, para, text: str):
        """
        Add formatted text to a paragraph, handling inline formatting.

        Parameters:
        - para: python-docx Paragraph object.
        - text: The text to add.
        """
        inline_elements = self.parser.parse_inline_elements(text)

        for inline_element in inline_elements:
            if inline_element.type == ElementType.PARAGRAPH:
                run = para.add_run(inline_element.content)
                self._apply_default_font(run)
            elif inline_element.type == ElementType.BOLD:
                run = para.add_run(inline_element.content)
                run.font.bold = True
                self._apply_default_font(run)
            elif inline_element.type == ElementType.ITALIC:
                run = para.add_run(inline_element.content)
                run.font.italic = True
                self._apply_default_font(run)
            elif inline_element.type == ElementType.INLINE_CODE:
                run = para.add_run(inline_element.content)
                run.font.name = 'Courier New'
                run.font.size = Pt(10)
            elif inline_element.type == ElementType.LINK:
                run = para.add_run(inline_element.content)
                run.font.color.rgb = RGBColor(0, 0, 255)
                run.font.underline = True
                self._apply_default_font(run)
            elif inline_element.type == ElementType.IMAGE:
                url = inline_element.attributes.get('url', '')
                para.add_run(f'[Image: {inline_element.content or url}]')
            elif inline_element.type == ElementType.STRIKETHROUGH:
                run = para.add_run(inline_element.content)
                run.font.strike = True
                self._apply_default_font(run)

    def _get_heading_style(self, level: int) -> dict:
        """
        获取标题样式（带缓存）

        Parameters:
        - level: 标题级别

        Returns:
        - dict: 样式字典
        """
        return WordStyleManager.get_heading_style(level)

    def _get_paragraph_style(self) -> dict:
        """
        获取段落样式（带缓存）

        Returns:
        - dict: 样式字典
        """
        return WordStyleManager.get_paragraph_style()

    def _apply_default_font(self, run):
        """
        Apply default font settings to a run.

        Parameters:
        - run: python-docx Run object.
        """
        try:
            from docx.shared import Pt
            from docx.oxml.ns import qn
        except ImportError:
            return

        style = self._get_paragraph_style()
        if "font_size" in style:
            run.font.size = Pt(style["font_size"])
        if "font_name" in style:
            run.font.name = style["font_name"]
            run._element.rPr.rFonts.set(qn('w:eastAsia'), style["font_name"])
