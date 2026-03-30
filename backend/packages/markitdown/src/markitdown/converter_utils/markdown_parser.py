from typing import List, Dict, Any, Optional
from dataclasses import dataclass
from enum import Enum
import re


class ElementType(Enum):
    """Markdown element types."""
    HEADING = "heading"
    PARAGRAPH = "paragraph"
    LIST = "list"
    LIST_ITEM = "list_item"
    CODE_BLOCK = "code_block"
    INLINE_CODE = "inline_code"
    BLOCKQUOTE = "blockquote"
    HORIZONTAL_RULE = "horizontal_rule"
    TABLE = "table"
    LINK = "link"
    IMAGE = "image"
    BOLD = "bold"
    ITALIC = "italic"
    STRIKETHROUGH = "strikethrough"
    FRONTMATTER = "frontmatter"
    DIVIDER = "divider"


@dataclass
class MarkdownElement:
    """Represents a parsed Markdown element."""
    type: ElementType
    content: str
    level: Optional[int] = None
    attributes: Optional[Dict[str, Any]] = None
    children: Optional[List['MarkdownElement']] = None

    def __post_init__(self):
        if self.attributes is None:
            self.attributes = {}
        if self.children is None:
            self.children = []


class MarkdownParser:
    """Parser for Markdown content into structured elements."""

    def __init__(self):
        self.heading_pattern = re.compile(r'^(#{1,6})\s+(.+)$')
        self.code_block_pattern = re.compile(r'^```(\w*)\n(.*?)\n```$', re.DOTALL)
        self.inline_code_pattern = re.compile(r'`([^`]+)`')
        self.link_pattern = re.compile(r'\[([^\]]+)\]\(([^)]+)\)')
        self.image_pattern = re.compile(r'!\[([^\]]*)\]\(([^)]+)\)')
        self.bold_pattern = re.compile(r'\*\*([^*]+)\*\*|__([^_]+)__')
        self.italic_pattern = re.compile(r'\*([^*]+)\*|_([^_]+)_')
        self.strikethrough_pattern = re.compile(r'~~([^~]+)~~')
        self.blockquote_pattern = re.compile(r'^>\s+(.+)$')
        self.horizontal_rule_pattern = re.compile(r'^[-*_]{3,}$')
        self.frontmatter_pattern = re.compile(r'^---\n(.*?)\n---$', re.DOTALL)
        self.divider_pattern = re.compile(r'^---$')
        self.list_pattern = re.compile(r'^(\s*)([-*+]|\d+\.)\s+(.+)$')
        self.table_pattern = re.compile(r'^\|(.+)\|$')

    def parse(self, markdown_content: str) -> List[MarkdownElement]:
        """
        Parse Markdown content into a list of elements.

        Parameters:
        - markdown_content: The Markdown content to parse.

        Returns:
        - List of MarkdownElement objects.
        """
        elements = []
        lines = markdown_content.split('\n')
        i = 0

        while i < len(lines):
            line = lines[i]
            stripped_line = line.strip()

            if not stripped_line:
                i += 1
                continue

            element, lines_consumed = self._parse_line(line, lines, i)
            if element:
                elements.append(element)
            i += lines_consumed

        return elements

    def _parse_line(self, line: str, lines: List[str], index: int) -> tuple[Optional[MarkdownElement], int]:
        """Parse a single line and return the element and number of lines consumed."""
        stripped_line = line.strip()

        heading_match = self.heading_pattern.match(line)
        if heading_match:
            level = len(heading_match.group(1))
            content = heading_match.group(2)
            return MarkdownElement(type=ElementType.HEADING, content=content, level=level), 1

        if self.code_block_pattern.match(stripped_line):
            return self._parse_code_block(lines, index)

        if self.divider_pattern.match(stripped_line):
            return MarkdownElement(type=ElementType.DIVIDER, content=''), 1

        if self.horizontal_rule_pattern.match(stripped_line):
            return MarkdownElement(type=ElementType.HORIZONTAL_RULE, content=''), 1

        if self.blockquote_pattern.match(line):
            content = self.blockquote_pattern.match(line).group(1)
            return MarkdownElement(type=ElementType.BLOCKQUOTE, content=content), 1

        if self.table_pattern.match(line):
            return self._parse_table(lines, index)

        list_match = self.list_pattern.match(line)
        if list_match:
            return self._parse_list(lines, index)

        if self.frontmatter_pattern.match(stripped_line):
            return self._parse_frontmatter(lines, index)

        return MarkdownElement(type=ElementType.PARAGRAPH, content=line), 1

    def _parse_code_block(self, lines: List[str], index: int) -> tuple[MarkdownElement, int]:
        """Parse a code block."""
        first_line = lines[index]
        lang_match = re.match(r'^```(\w*)', first_line)
        lang = lang_match.group(1) if lang_match else ''
        content_lines = []
        i = index + 1

        while i < len(lines) and not lines[i].strip().startswith('```'):
            content_lines.append(lines[i])
            i += 1

        content = '\n'.join(content_lines)
        return MarkdownElement(
            type=ElementType.CODE_BLOCK,
            content=content,
            attributes={'language': lang}
        ), i - index + 1

    def _parse_table(self, lines: List[str], index: int) -> tuple[MarkdownElement, int]:
        """Parse a Markdown table."""
        table_lines = []
        i = index

        while i < len(lines) and self.table_pattern.match(lines[i]):
            table_lines.append(lines[i])
            i += 1

        rows = []
        for line in table_lines:
            cells = [cell.strip() for cell in line.split('|')[1:-1]]
            rows.append(cells)

        return MarkdownElement(
            type=ElementType.TABLE,
            content='',
            attributes={'rows': rows}
        ), len(table_lines)

    def _parse_list(self, lines: List[str], index: int) -> tuple[MarkdownElement, int]:
        """Parse a list."""
        items = []
        i = index

        while i < len(lines):
            list_match = self.list_pattern.match(lines[i])
            if not list_match:
                break

            indent = len(list_match.group(1))
            marker = list_match.group(2)
            content = list_match.group(3)

            is_ordered = marker.endswith('.')
            items.append({
                'content': content,
                'indent': indent,
                'is_ordered': is_ordered
            })
            i += 1

        list_items = [
            MarkdownElement(
                type=ElementType.LIST_ITEM,
                content=item['content'],
                attributes={'indent': item['indent'], 'is_ordered': item['is_ordered']}
            )
            for item in items
        ]

        return MarkdownElement(
            type=ElementType.LIST,
            content='',
            children=list_items
        ), len(items)

    def _parse_frontmatter(self, lines: List[str], index: int) -> tuple[MarkdownElement, int]:
        """Parse YAML frontmatter."""
        first_line = lines[index]
        if not first_line.strip().startswith('---'):
            return None, 1

        content_lines = []
        i = index + 1

        while i < len(lines) and not lines[i].strip().startswith('---'):
            content_lines.append(lines[i])
            i += 1

        content = '\n'.join(content_lines)
        return MarkdownElement(
            type=ElementType.FRONTMATTER,
            content=content
        ), i - index + 1

    def parse_inline_elements(self, text: str) -> List[MarkdownElement]:
        """
        Parse inline elements (bold, italic, links, images, code) from text.

        Parameters:
        - text: The text to parse.

        Returns:
        - List of MarkdownElement objects representing inline elements.
        """
        elements = []
        remaining = text

        while remaining:
            link_match = self.link_pattern.search(remaining)
            image_match = self.image_pattern.search(remaining)
            bold_match = self.bold_pattern.search(remaining)
            italic_match = self.italic_pattern.search(remaining)
            code_match = self.inline_code_pattern.search(remaining)
            strikethrough_match = self.strikethrough_pattern.search(remaining)

            matches = []
            if link_match:
                matches.append(('link', link_match))
            if image_match:
                matches.append(('image', image_match))
            if bold_match:
                matches.append(('bold', bold_match))
            if italic_match:
                matches.append(('italic', italic_match))
            if code_match:
                matches.append(('code', code_match))
            if strikethrough_match:
                matches.append(('strikethrough', strikethrough_match))

            if not matches:
                if remaining:
                    elements.append(MarkdownElement(type=ElementType.PARAGRAPH, content=remaining))
                break

            matches.sort(key=lambda x: x[1].start())
            match_type, match = matches[0]

            if match.start() > 0:
                elements.append(MarkdownElement(type=ElementType.PARAGRAPH, content=remaining[:match.start()]))

            if match_type == 'link':
                elements.append(MarkdownElement(
                    type=ElementType.LINK,
                    content=match.group(1),
                    attributes={'url': match.group(2)}
                ))
            elif match_type == 'image':
                elements.append(MarkdownElement(
                    type=ElementType.IMAGE,
                    content=match.group(1),
                    attributes={'url': match.group(2)}
                ))
            elif match_type == 'bold':
                elements.append(MarkdownElement(
                    type=ElementType.BOLD,
                    content=match.group(1) or match.group(2)
                ))
            elif match_type == 'italic':
                elements.append(MarkdownElement(
                    type=ElementType.ITALIC,
                    content=match.group(1) or match.group(2)
                ))
            elif match_type == 'code':
                elements.append(MarkdownElement(
                    type=ElementType.INLINE_CODE,
                    content=match.group(1)
                ))
            elif match_type == 'strikethrough':
                elements.append(MarkdownElement(
                    type=ElementType.STRIKETHROUGH,
                    content=match.group(1)
                ))

            remaining = remaining[match.end():]

        return elements

    def get_document_title(self, markdown_content: str) -> Optional[str]:
        """
        Extract the document title from Markdown content.

        Parameters:
        - markdown_content: The Markdown content to parse.

        Returns:
        - The document title if found, None otherwise.
        """
        lines = markdown_content.split('\n')
        for line in lines:
            heading_match = self.heading_pattern.match(line)
            if heading_match and len(heading_match.group(1)) == 1:
                return heading_match.group(2)
        return None
