from typing import List, Dict, Optional, Tuple
from dataclasses import dataclass
import re


@dataclass
class Page:
    """Represents a slide page."""
    lines: List[str]
    metadata: Optional[Dict[str, any]] = None

    def __post_init__(self):
        if self.metadata is None:
            self.metadata = {}


class FrontMatterParser:
    """FrontMatter 解析器 - 借鉴 Moffee"""

    FRONTMATTER_PATTERN = re.compile(r'^---\n(.*?)\n---$', re.DOTALL)
    KEY_VALUE_PATTERN = re.compile(r'^(\w+):\s*(.+)$')

    @staticmethod
    def parse(markdown_content: str) -> Tuple[Dict[str, any], str]:
        """
        解析 Markdown 内容中的 FrontMatter

        :param markdown_content: Markdown 内容
        :return: (frontmatter 字典, 去除 frontmatter 后的内容)
        """
        match = FrontMatterParser.FRONTMATTER_PATTERN.match(markdown_content)

        if not match:
            return {}, markdown_content

        frontmatter_text = match.group(1)
        frontmatter = {}

        for line in frontmatter_text.split('\n'):
            line = line.strip()
            if not line:
                continue

            kv_match = FrontMatterParser.KEY_VALUE_PATTERN.match(line)
            if kv_match:
                key = kv_match.group(1)
                value = kv_match.group(2).strip()

                value = FrontMatterParser._parse_value(value)
                frontmatter[key] = value

        remaining_content = markdown_content[match.end():].strip()
        return frontmatter, remaining_content

    @staticmethod
    def _parse_value(value: str) -> any:
        """
        解析值（支持布尔值、数字、字符串）

        :param value: 字符串值
        :return: 解析后的值
        """
        if value.lower() in ('true', 'yes'):
            return True
        elif value.lower() in ('false', 'no'):
            return False

        try:
            if '.' in value:
                return float(value)
            else:
                return int(value)
        except ValueError:
            pass

        return value.strip('"\'')

    @staticmethod
    def get_theme(frontmatter: Dict[str, any]) -> str:
        """
        从 FrontMatter 获取主题

        :param frontmatter: FrontMatter 字典
        :return: 主题名称
        """
        return frontmatter.get('theme', 'default')

    @staticmethod
    def get_aspect_ratio(frontmatter: Dict[str, any]) -> str:
        """
        从 FrontMatter 获取宽高比

        :param frontmatter: FrontMatter 字典
        :return: 宽高比
        """
        return frontmatter.get('aspect_ratio', '16:9')


class LayoutParser:
    """布局解析器 - 借鉴 Moffee"""

    LAYOUT_PATTERN = re.compile(r'^<!--\s*layout:\s*(\w+)\s*-->$')
    COLUMN_PATTERN = re.compile(r'^<!--\s*columns:\s*(\d+)\s*-->$')

    @staticmethod
    def parse_layout(line: str) -> Optional[str]:
        """
        解析布局指令

        :param line: 行内容
        :return: 布局类型或 None
        """
        match = LayoutParser.LAYOUT_PATTERN.match(line.strip())
        if match:
            return match.group(1)
        return None

    @staticmethod
    def parse_columns(line: str) -> Optional[int]:
        """
        解析列数指令

        :param line: 行内容
        :return: 列数或 None
        """
        match = LayoutParser.COLUMN_PATTERN.match(line.strip())
        if match:
            return int(match.group(1))
        return None

    @staticmethod
    def get_default_layout() -> str:
        """
        获取默认布局

        :return: 默认布局名称
        """
        return 'center'


class SlideCompositor:
    """幻灯片合成器 - 借鉴 Moffee"""

    DIVIDER_PATTERN = re.compile(r'^---$')
    HEADER_PATTERN = re.compile(r'^(#{1,3})\s+(.+)$')
    CODE_BLOCK_PATTERN = re.compile(r'^```(\w*)\n(.*?)\n```$', re.DOTALL)

    @staticmethod
    def composite(markdown_content: str) -> List[Page]:
        """
        将 Markdown 内容合成为幻灯片页面

        分页标准:
        - 新的 h1/h2/h3 标题（除非紧跟另一个标题）
        - "---" 分隔符

        :param markdown_content: Markdown 内容
        :return: 页面列表
        """
        frontmatter, content = FrontMatterParser.parse(markdown_content)
        pages: List[Page] = []

        current_page_lines: List[str] = []
        current_in_code_block = False
        current_code_block_lines: List[str] = []
        current_code_lang = ''
        prev_header_level = 0

        lines = content.split('\n')

        for line in lines:
            stripped = line.strip()

            if not stripped:
                current_page_lines.append(line)
                continue

            if current_in_code_block:
                if stripped.startswith('```'):
                    current_in_code_block = False
                    current_code_block_lines.append(line)
                    current_page_lines.extend(current_code_block_lines)
                    current_code_block_lines = []
                else:
                    current_code_block_lines.append(line)
                continue

            if stripped.startswith('```'):
                current_in_code_block = True
                current_code_lang = stripped[3:].strip()
                current_code_block_lines = [line]
                continue

            header_match = SlideCompositor.HEADER_PATTERN.match(line)
            if header_match:
                level = len(header_match.group(1))
                title = header_match.group(2)

                if level <= 3 and prev_header_level > 0:
                    if current_page_lines:
                        pages.append(Page(lines=current_page_lines, metadata=frontmatter.copy()))
                        current_page_lines = []

                current_page_lines.append(line)
                prev_header_level = level
                continue

            if SlideCompositor.DIVIDER_PATTERN.match(stripped):
                if current_page_lines:
                    pages.append(Page(lines=current_page_lines, metadata=frontmatter.copy()))
                    current_page_lines = []
                continue

            current_page_lines.append(line)

        if current_page_lines:
            pages.append(Page(lines=current_page_lines, metadata=frontmatter.copy()))

        return pages

    @staticmethod
    def extract_title(page: Page) -> Optional[str]:
        """
        从页面提取标题

        :param page: 页面对象
        :return: 标题或 None
        """
        for line in page.lines:
            header_match = SlideCompositor.HEADER_PATTERN.match(line)
            if header_match:
                return header_match.group(2)
        return None

    @staticmethod
    def extract_content(page: Page) -> List[str]:
        """
        从页面提取内容（排除标题）

        :param page: 页面对象
        :return: 内容行列表
        """
        content_lines = []
        found_header = False

        for line in page.lines:
            if not found_header:
                header_match = SlideCompositor.HEADER_PATTERN.match(line)
                if header_match:
                    found_header = True
                    continue
            content_lines.append(line)

        return content_lines

    @staticmethod
    def has_code_block(page: Page) -> bool:
        """
        检查页面是否包含代码块

        :param page: 页面对象
        :return: 是否包含代码块
        """
        for line in page.lines:
            if line.strip().startswith('```'):
                return True
        return False

    @staticmethod
    def extract_code_blocks(page: Page) -> List[Tuple[str, str]]:
        """
        提取页面中的所有代码块

        :param page: 页面对象
        :return: 代码块列表，每个元素为 (语言, 代码内容)
        """
        code_blocks = []
        in_code_block = False
        current_code_lines = []
        current_lang = ''

        for line in page.lines:
            stripped = line.strip()

            if not in_code_block:
                if stripped.startswith('```'):
                    in_code_block = True
                    current_lang = stripped[3:].strip()
                    current_code_lines = []
                continue

            if stripped.startswith('```'):
                in_code_block = False
                code_blocks.append((current_lang, '\n'.join(current_code_lines)))
                current_code_lines = []
            else:
                current_code_lines.append(line)

        if in_code_block:
            code_blocks.append((current_lang, '\n'.join(current_code_lines)))

        return code_blocks

    @staticmethod
    def extract_lists(page: Page) -> List[List[str]]:
        """
        提取页面中的列表

        :param page: 页面对象
        :return: 列表项列表
        """
        lists = []
        current_list = []
        in_list = False

        for line in page.lines:
            stripped = line.strip()
            if stripped.startswith(('-', '*', '+')) or re.match(r'^\d+\.', stripped):
                if not in_list:
                    in_list = True
                    current_list = []
                current_list.append(stripped)
            else:
                if in_list:
                    lists.append(current_list)
                    current_list = []
                    in_list = False

        if in_list and current_list:
            lists.append(current_list)

        return lists
