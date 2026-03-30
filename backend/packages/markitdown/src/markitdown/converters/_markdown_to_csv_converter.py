from typing import Any, BinaryIO
from io import BytesIO
import csv
import re
import io

from .._reverse_converter import ReverseDocumentConverter, ReverseConverterResult
from .._stream_info import StreamInfo
from ..converter_utils import (
    MarkdownParser,
    MarkdownElement,
    ElementType,
)


class MarkdownToCsvConverter(ReverseDocumentConverter):
    """Converter for Markdown to CSV format."""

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
        return output_format.lower() == 'csv' and (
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
        Convert Markdown to CSV format.

        Parameters:
        - file_stream: The file-like object to convert (Markdown).
        - stream_info: The StreamInfo object containing metadata about the file.
        - output_format: The desired output format.
        - kwargs: Additional keyword arguments.

        Returns:
        - ReverseConverterResult: The result of the conversion.
        """
        try:
            markdown_content = file_stream.read().decode('utf-8')
        except UnicodeDecodeError as e:
            raise RuntimeError(f"Failed to decode Markdown content: {str(e)}") from e

        try:
            elements = self.parser.parse(markdown_content)
        except Exception as e:
            raise RuntimeError(f"Failed to parse Markdown content: {str(e)}") from e

        try:
            output_stream = BytesIO()
            output_stream.write(b'\xef\xbb\xbf')
            text_stream = io.TextIOWrapper(output_stream, encoding='utf-8', newline='')
        except Exception as e:
            raise RuntimeError(f"Failed to create output stream: {str(e)}") from e

        try:
            csv_writer = csv.writer(text_stream, lineterminator='\n')
        except Exception as e:
            raise RuntimeError(f"Failed to create CSV writer: {str(e)}") from e

        try:
            title = self.parser.get_document_title(markdown_content)
        except Exception as e:
            raise RuntimeError(f"Failed to extract document title: {str(e)}") from e

        if title:
            try:
                csv_writer.writerow(['Title', title])
                csv_writer.writerow([])
            except Exception as e:
                raise RuntimeError(f"Failed to write title to CSV: {str(e)}") from e

        try:
            for element in elements:
                self._process_element(csv_writer, element)
        except Exception as e:
            raise RuntimeError(f"Failed to process Markdown elements: {str(e)}") from e

        try:
            text_stream.detach()
        except Exception as e:
            raise RuntimeError(f"Failed to detach text stream: {str(e)}") from e

        try:
            output_stream.seek(0)
        except Exception as e:
            raise RuntimeError(f"Failed to seek output stream: {str(e)}") from e

        return ReverseConverterResult(
            output_stream=output_stream,
            output_format='csv',
            title=title or stream_info.filename
        )

    def _process_element(self, csv_writer, element: MarkdownElement):
        """
        Process a Markdown element and write it to CSV.

        Parameters:
        - csv_writer: csv.writer object.
        - element: The MarkdownElement to process.
        """
        if element.type == ElementType.HEADING:
            self._process_heading(csv_writer, element)
        elif element.type == ElementType.PARAGRAPH:
            self._process_paragraph(csv_writer, element)
        elif element.type == ElementType.LIST:
            self._process_list(csv_writer, element)
        elif element.type == ElementType.CODE_BLOCK:
            self._process_code_block(csv_writer, element)
        elif element.type == ElementType.BLOCKQUOTE:
            self._process_blockquote(csv_writer, element)
        elif element.type == ElementType.TABLE:
            self._process_table(csv_writer, element)
        elif element.type == ElementType.HORIZONTAL_RULE:
            self._process_horizontal_rule(csv_writer, element)
        elif element.type == ElementType.DIVIDER:
            csv_writer.writerow([])

    def _process_heading(self, csv_writer, element: MarkdownElement):
        """
        Process a heading element.

        Parameters:
        - csv_writer: csv.writer object.
        - element: The heading MarkdownElement.
        """
        level = element.level or 1
        prefix = '#' * level
        csv_writer.writerow([f'{prefix} {element.content}'])

    def _process_paragraph(self, csv_writer, element: MarkdownElement):
        """
        Process a paragraph element.

        Parameters:
        - csv_writer: csv.writer object.
        - element: The paragraph MarkdownElement.
        """
        text = self._clean_text(element.content)
        csv_writer.writerow(['Paragraph', text])

    def _process_list(self, csv_writer, element: MarkdownElement):
        """
        Process a list element.

        Parameters:
        - csv_writer: csv.writer object.
        - element: The list MarkdownElement.
        """
        for item in element.children or []:
            if item.type == ElementType.LIST_ITEM:
                is_ordered = item.attributes.get('is_ordered', False)
                indent = item.attributes.get('indent', 0)
                prefix = f"{indent // 2 + 1}. " if is_ordered else "• "

                text = self._clean_text(item.content)
                csv_writer.writerow(['List Item', prefix + text])

    def _process_code_block(self, csv_writer, element: MarkdownElement):
        """
        Process a code block element.

        Parameters:
        - csv_writer: csv.writer object.
        - element: The code block MarkdownElement.
        """
        lang = element.attributes.get('language', '')
        csv_writer.writerow(['Code Block', f'Language: {lang}'])

        code_lines = element.content.split('\n')
        for line in code_lines:
            csv_writer.writerow(['Code', line])

    def _process_blockquote(self, csv_writer, element: MarkdownElement):
        """
        Process a blockquote element.

        Parameters:
        - csv_writer: csv.writer object.
        - element: The blockquote MarkdownElement.
        """
        text = self._clean_text(element.content)
        csv_writer.writerow(['Blockquote', text])

    def _process_table(self, csv_writer, element: MarkdownElement):
        """
        Process a table element.

        Parameters:
        - csv_writer: csv.writer object.
        - element: The table MarkdownElement.
        """
        rows = element.attributes.get('rows', [])
        if not rows:
            return

        csv_writer.writerow(['Table', 'Start'])

        for i, row_data in enumerate(rows):
            csv_writer.writerow([f'Row {i + 1}'] + row_data)

        csv_writer.writerow(['Table', 'End'])

    def _process_horizontal_rule(self, csv_writer, element: MarkdownElement):
        """
        Process a horizontal rule element.

        Parameters:
        - csv_writer: csv.writer object.
        - element: The horizontal rule MarkdownElement.
        """
        csv_writer.writerow(['Horizontal Rule', '---'])

    def _clean_text(self, text: str) -> str:
        """
        Clean text by removing excessive whitespace and special characters.

        Parameters:
        - text: The text to clean.

        Returns:
        - The cleaned text.
        """
        text = re.sub(r'\s+', ' ', text)
        text = text.strip()
        return text
