from typing import Any, BinaryIO
from io import BytesIO
from openpyxl.styles import Font, Alignment, PatternFill

from .._reverse_converter import ReverseDocumentConverter, ReverseConverterResult
from .._stream_info import StreamInfo
from ..converter_utils import (
    MarkdownParser,
    MarkdownElement,
    ElementType,
)


class MarkdownToXlsxConverter(ReverseDocumentConverter):
    """Converter for Markdown to Excel (.xlsx) format."""

    def __init__(self):
        self.parser = MarkdownParser()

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
        return output_format.lower() == 'xlsx' and (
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
        Convert Markdown to Excel (.xlsx) format.

        Parameters:
        - file_stream: The file-like object to convert (Markdown).
        - stream_info: The StreamInfo object containing metadata about the file.
        - output_format: The desired output format.
        - kwargs: Additional keyword arguments.

        Returns:
        - ReverseConverterResult: The result of the conversion.
        """
        try:
            from openpyxl import Workbook
            from openpyxl.styles import Font, Alignment, PatternFill
        except ImportError as e:
            raise ImportError(
                "openpyxl is required for Markdown to Excel conversion. "
                "Install it with: pip install openpyxl"
            ) from e

        try:
            markdown_content = file_stream.read().decode('utf-8')
        except UnicodeDecodeError as e:
            raise RuntimeError(f"Failed to decode Markdown content: {str(e)}") from e

        try:
            elements = self.parser.parse(markdown_content)
        except Exception as e:
            raise RuntimeError(f"Failed to parse Markdown content: {str(e)}") from e

        try:
            wb = Workbook()
        except Exception as e:
            raise RuntimeError(f"Failed to create Excel workbook: {str(e)}") from e

        try:
            ws = wb.active
            ws.title = "Content"
        except Exception as e:
            raise RuntimeError(f"Failed to create worksheet: {str(e)}") from e

        row = 1

        try:
            title = self.parser.get_document_title(markdown_content)
        except Exception as e:
            raise RuntimeError(f"Failed to extract document title: {str(e)}") from e

        if title:
            try:
                ws.cell(row=row, column=1, value=title)
                ws.cell(row=row, column=1).font = Font(size=16, bold=True)
                ws.cell(row=row, column=1).alignment = Alignment(horizontal='center')
            except Exception as e:
                raise RuntimeError(f"Failed to set title cell: {str(e)}") from e
            row += 2

        try:
            for element in elements:
                row = self._process_element(ws, element, row)
        except Exception as e:
            raise RuntimeError(f"Failed to process Markdown elements: {str(e)}") from e

        output_stream = BytesIO()

        try:
            wb.save(output_stream)
        except Exception as e:
            raise RuntimeError(f"Failed to save Excel workbook: {str(e)}") from e

        try:
            output_stream.seek(0)
        except Exception as e:
            raise RuntimeError(f"Failed to seek output stream: {str(e)}") from e

        return ReverseConverterResult(
            output_stream=output_stream,
            output_format='xlsx',
            title=title or stream_info.filename
        )

    def _process_element(self, ws, element: MarkdownElement, row: int) -> int:
        """
        Process a Markdown element and add it to the worksheet.

        Parameters:
        - ws: openpyxl Worksheet object.
        - element: The MarkdownElement to process.
        - row: The current row number.

        Returns:
        - The new row number after processing.
        """
        if element.type == ElementType.HEADING:
            row = self._process_heading(ws, element, row)
        elif element.type == ElementType.PARAGRAPH:
            row = self._process_paragraph(ws, element, row)
        elif element.type == ElementType.LIST:
            row = self._process_list(ws, element, row)
        elif element.type == ElementType.CODE_BLOCK:
            row = self._process_code_block(ws, element, row)
        elif element.type == ElementType.BLOCKQUOTE:
            row = self._process_blockquote(ws, element, row)
        elif element.type == ElementType.TABLE:
            row = self._process_table(ws, element, row)
        elif element.type == ElementType.HORIZONTAL_RULE:
            row = self._process_horizontal_rule(ws, element, row)
        elif element.type == ElementType.DIVIDER:
            row += 1

        return row

    def _process_heading(self, ws, element: MarkdownElement, row: int) -> int:
        """
        Process a heading element.

        Parameters:
        - ws: openpyxl Worksheet object.
        - element: The heading MarkdownElement.
        - row: The current row number.

        Returns:
        - The new row number after processing.
        """
        level = element.level or 1
        font_size = max(12, 20 - level * 2)

        cell = ws.cell(row=row, column=1, value=element.content)
        cell.font = Font(size=font_size, bold=True)
        cell.alignment = Alignment(horizontal='left', vertical='top', wrap_text=True)

        return row + 1

    def _process_paragraph(self, ws, element: MarkdownElement, row: int) -> int:
        """
        Process a paragraph element.

        Parameters:
        - ws: openpyxl Worksheet object.
        - element: The paragraph MarkdownElement.
        - row: The current row number.

        Returns:
        - The new row number after processing.
        """
        cell = ws.cell(row=row, column=1, value=element.content)
        cell.font = Font(size=11)
        cell.alignment = Alignment(horizontal='left', vertical='top', wrap_text=True)

        return row + 1

    def _process_list(self, ws, element: MarkdownElement, row: int) -> int:
        """
        Process a list element.

        Parameters:
        - ws: openpyxl Worksheet object.
        - element: The list MarkdownElement.
        - row: The current row number.

        Returns:
        - The new row number after processing.
        """
        for item in element.children or []:
            if item.type == ElementType.LIST_ITEM:
                is_ordered = item.attributes.get('is_ordered', False)
                indent = item.attributes.get('indent', 0)
                prefix = f"{indent // 2 + 1}. " if is_ordered else "• "

                cell = ws.cell(row=row, column=1, value=prefix + item.content)
                cell.font = Font(size=11)
                cell.alignment = Alignment(horizontal='left', vertical='top', wrap_text=True, indent=indent // 2)

                row += 1

        return row

    def _process_code_block(self, ws, element: MarkdownElement, row: int) -> int:
        """
        Process a code block element.

        Parameters:
        - ws: openpyxl Worksheet object.
        - element: The code block MarkdownElement.
        - row: The current row number.

        Returns:
        - The new row number after processing.
        """
        lang = element.attributes.get('language', '')
        if lang:
            cell = ws.cell(row=row, column=1, value=f"Code ({lang}):")
            cell.font = Font(size=10, italic=True)
            row += 1

        cell = ws.cell(row=row, column=1, value=element.content)
        cell.font = Font(name='Courier New', size=10)
        cell.alignment = Alignment(horizontal='left', vertical='top', wrap_text=True)
        cell.fill = PatternFill(start_color='F5F5F5', end_color='F5F5F5', fill_type='solid')

        return row + 1

    def _process_blockquote(self, ws, element: MarkdownElement, row: int) -> int:
        """
        Process a blockquote element.

        Parameters:
        - ws: openpyxl Worksheet object.
        - element: The blockquote MarkdownElement.
        - row: The current row number.

        Returns:
        - The new row number after processing.
        """
        cell = ws.cell(row=row, column=1, value=f"> {element.content}")
        cell.font = Font(size=11, italic=True)
        cell.alignment = Alignment(horizontal='left', vertical='top', wrap_text=True)

        return row + 1

    def _process_table(self, ws, element: MarkdownElement, row: int) -> int:
        """
        Process a table element.

        Parameters:
        - ws: openpyxl Worksheet object.
        - element: The table MarkdownElement.
        - row: The current row number.

        Returns:
        - The new row number after processing.
        """
        rows = element.attributes.get('rows', [])
        if not rows:
            return row

        for i, row_data in enumerate(rows):
            for j, cell_data in enumerate(row_data):
                cell = ws.cell(row=row + i, column=j + 1, value=cell_data)

                if i == 0:
                    cell.font = Font(size=11, bold=True)
                    cell.fill = PatternFill(start_color='E0E0E0', end_color='E0E0E0', fill_type='solid')
                else:
                    cell.font = Font(size=11)

                cell.alignment = Alignment(horizontal='center', vertical='center', wrap_text=True)

        return row + len(rows)

    def _process_horizontal_rule(self, ws, element: MarkdownElement, row: int) -> int:
        """
        Process a horizontal rule element.

        Parameters:
        - ws: openpyxl Worksheet object.
        - element: The horizontal rule MarkdownElement.
        - row: The current row number.

        Returns:
        - The new row number after processing.
        """
        cell = ws.cell(row=row, column=1, value="---")
        cell.font = Font(size=11)
        cell.alignment = Alignment(horizontal='center')

        return row + 1
