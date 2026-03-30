from typing import List, Dict, Optional
from collections import defaultdict


class HeaderNumbering:
    """标题编号器 - 借鉴 md2doc-plus"""

    def __init__(self):
        self.level_counters = defaultdict(int)
        self.number_stack: List[int] = []

    def enter_level(self, level: int) -> str:
        """
        进入指定标题级别，返回编号

        :param level: 标题级别 (1-6)
        :return: 标题编号 (如 "1.1", "1.2.1")
        """
        for i in range(level + 1, 7):
            self.level_counters[i] = 0

        self.level_counters[level] += 1

        while len(self.number_stack) >= level:
            self.number_stack.pop()
        self.number_stack.append(self.level_counters[level])

        return self.get_number()

    def get_number(self) -> str:
        """获取当前编号"""
        return ".".join(str(n) for n in self.number_stack)

    def reset(self):
        """重置编号器"""
        self.level_counters = defaultdict(int)
        self.number_stack = []


class WordStyleManager:
    """Word 样式管理器 - 借鉴 md2doc-plus"""

    HEADING_STYLES = {
        1: {"font_size": 22, "font_name": "宋体", "bold": True, "color": "000000"},
        2: {"font_size": 20, "font_name": "宋体", "bold": True, "color": "000000"},
        3: {"font_size": 18, "font_name": "宋体", "bold": True, "color": "000000"},
        4: {"font_size": 16, "font_name": "宋体", "bold": True, "color": "000000"},
        5: {"font_size": 14, "font_name": "宋体", "bold": True, "color": "000000"},
        6: {"font_size": 12, "font_name": "宋体", "bold": True, "color": "000000"},
    }

    DEFAULT_PARAGRAPH_STYLE = {
        "font_size": 12,
        "font_name": "宋体",
        "line_spacing": 1.5,
        "first_line_indent": 2,
    }

    @staticmethod
    def get_heading_style(level: int) -> Dict[str, any]:
        """
        获取指定级别的标题样式

        :param level: 标题级别 (1-6)
        :return: 样式字典
        """
        return WordStyleManager.HEADING_STYLES.get(level, WordStyleManager.HEADING_STYLES[6])

    @staticmethod
    def get_paragraph_style() -> Dict[str, any]:
        """
        获取默认段落样式

        :return: 样式字典
        """
        return WordStyleManager.DEFAULT_PARAGRAPH_STYLE.copy()

    @staticmethod
    def apply_style_to_paragraph(paragraph, style: Dict[str, any]):
        """
        应用样式到段落

        :param paragraph: python-docx 段落对象
        :param style: 样式字典
        """
        run = paragraph.runs[0] if paragraph.runs else paragraph.add_run()

        if "font_size" in style:
            run.font.size = style["font_size"]
        if "font_name" in style:
            run.font.name = style["font_name"]
            run._element.rPr.rFonts.set(qn('w:eastAsia'), style["font_name"])
        if "bold" in style:
            run.font.bold = style["bold"]
        if "color" in style:
            run.font.color.rgb = RGBColor.from_string(style["color"])

        if "line_spacing" in style:
            paragraph.paragraph_format.line_spacing = style["line_spacing"]
        if "first_line_indent" in style:
            paragraph.paragraph_format.first_line_indent = Pt(style["first_line_indent"] * 12)


class MarkdownTableParser:
    """Markdown 表格解析器 - 借鉴 md2doc-plus"""

    @staticmethod
    def parse_table(markdown_table: str) -> List[List[str]]:
        """
        解析 Markdown 表格

        :param markdown_table: Markdown 表格字符串
        :return: 二维列表，每个元素是单元格内容
        """
        lines = markdown_table.strip().split('\n')
        table_data = []

        for line in lines:
            if line.strip().startswith('|'):
                cells = [cell.strip() for cell in line.split('|')[1:-1]]
                table_data.append(cells)

        return table_data

    @staticmethod
    def is_header_separator(line: str) -> bool:
        """
        判断是否是表头分隔行

        :param line: 表格行
        :return: 是否是分隔行
        """
        stripped = line.strip()
        if not stripped.startswith('|'):
            return False

        cells = [cell.strip() for cell in line.split('|')[1:-1]]
        return all(re.match(r'^[-:]+$', cell) for cell in cells)

    @staticmethod
    def get_table_alignment(cell: str) -> str:
        """
        获取单元格对齐方式

        :param cell: 单元格内容（分隔符）
        :return: 对齐方式 ('left', 'center', 'right')
        """
        stripped = cell.strip()
        if stripped.startswith(':') and stripped.endswith(':'):
            return 'center'
        elif stripped.endswith(':'):
            return 'right'
        else:
            return 'left'


class ParagraphFormatter:
    """段落格式化器 - 借鉴 md2doc-plus"""

    @staticmethod
    def format_paragraph(paragraph, text: str, style: Optional[Dict[str, any]] = None):
        """
        格式化段落

        :param paragraph: python-docx 段落对象
        :param text: 段落文本
        :param style: 可选样式字典
        """
        if style is None:
            style = WordStyleManager.get_paragraph_style()

        run = paragraph.add_run(text)

        if "font_size" in style:
            run.font.size = Pt(style["font_size"])
        if "font_name" in style:
            run.font.name = style["font_name"]
            run._element.rPr.rFonts.set(qn('w:eastAsia'), style["font_name"])

        if "line_spacing" in style:
            paragraph.paragraph_format.line_spacing = style["line_spacing"]
        if "first_line_indent" in style:
            paragraph.paragraph_format.first_line_indent = Pt(style["first_line_indent"] * 12)

    @staticmethod
    def add_formatted_text(paragraph, text: str, **kwargs):
        """
        添加格式化文本

        :param paragraph: python-docx 段落对象
        :param text: 文本内容
        :param kwargs: 格式化参数 (bold, italic, underline, color, size)
        """
        run = paragraph.add_run(text)

        if kwargs.get('bold'):
            run.font.bold = True
        if kwargs.get('italic'):
            run.font.italic = True
        if kwargs.get('underline'):
            run.font.underline = True
        if kwargs.get('color'):
            run.font.color.rgb = RGBColor.from_string(kwargs['color'])
        if kwargs.get('size'):
            run.font.size = Pt(kwargs['size'])


try:
    from docx.shared import Pt
    from docx.oxml.ns import qn
    from docx.oxml import OxmlElement
    from docx.enum.text import WD_ALIGN_PARAGRAPH
    from docx.shared import RGBColor
except ImportError:
    Pt = None
    qn = None
    OxmlElement = None
    WD_ALIGN_PARAGRAPH = None
    RGBColor = None
