from typing import Any, BinaryIO, Optional
from abc import ABC, abstractmethod
from io import BytesIO
from ._stream_info import StreamInfo


class ReverseConverterResult:
    """The result of converting Markdown to another format."""

    def __init__(
        self,
        output_stream: BytesIO,
        *,
        output_format: str,
        title: Optional[str] = None,
    ):
        """
        Initialize the ReverseConverterResult.

        Parameters:
        - output_stream: The converted output as a BytesIO stream.
        - output_format: The format of the output (e.g., 'docx', 'pptx', 'xlsx', 'csv').
        - title: Optional title of the document.
        """
        self.output_stream = output_stream
        self.output_format = output_format
        self.title = title

    def get_bytes(self) -> bytes:
        """Get the output as bytes."""
        return self.output_stream.getvalue()

    def __str__(self) -> str:
        """Return the output format and title."""
        return f"{self.output_format}: {self.title or 'Untitled'}"


class ReverseDocumentConverter(ABC):
    """Abstract superclass of all ReverseDocumentConverters (Markdown to other formats)."""

    def accepts(
        self,
        file_stream: BinaryIO,
        stream_info: StreamInfo,
        output_format: str,
        **kwargs: Any,
    ) -> bool:
        """
        Return a quick determination on if the converter should attempt converting the Markdown.

        Parameters:
        - file_stream: The file-like object to convert (Markdown).
        - stream_info: The StreamInfo object containing metadata about the file.
        - output_format: The desired output format (e.g., 'docx', 'pptx', 'xlsx', 'csv').
        - kwargs: Additional keyword arguments for the converter.

        Returns:
        - bool: True if the converter can handle the conversion, False otherwise.
        """
        raise NotImplementedError(
            f"The subclass, {type(self).__name__}, must implement the accepts() method to determine if they can handle the conversion."
        )

    @abstractmethod
    def convert(
        self,
        file_stream: BinaryIO,
        stream_info: StreamInfo,
        output_format: str,
        **kwargs: Any,
    ) -> ReverseConverterResult:
        """
        Convert a Markdown document to another format.

        Parameters:
        - file_stream: The file-like object to convert (Markdown).
        - stream_info: The StreamInfo object containing metadata about the file.
        - output_format: The desired output format (e.g., 'docx', 'pptx', 'xlsx', 'csv').
        - kwargs: Additional keyword arguments for the converter.

        Returns:
        - ReverseConverterResult: The result of the conversion, which includes the output stream and metadata.
        """
        raise NotImplementedError("Subclasses must implement this method")
