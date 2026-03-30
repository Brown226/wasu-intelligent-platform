from typing import List, Dict, Any, Optional
from dataclasses import dataclass
from pptx import Presentation
from pptx.util import Pt, Inches
import re


@dataclass
class PlaceholderInfo:
    """占位符信息"""
    placeholder: str
    slide_index: int
    shape_index: int
    shape_name: str
    full_text: str
    position: tuple
    size: tuple


@dataclass
class SlideLayoutInfo:
    """幻灯片布局信息"""
    layout_name: str
    slide_index: int
    text_shapes: List[Dict[str, Any]]
    picture_shapes: List[Dict[str, Any]]
    table_shapes: List[Dict[str, Any]]
    placeholders: List[PlaceholderInfo]


@dataclass
class TemplateInfo:
    """模板信息"""
    template_path: str
    total_slides: int
    slide_width: int
    slide_height: int
    layouts: List[str]
    slide_infos: List[SlideLayoutInfo]
    all_placeholders: List[PlaceholderInfo]


class TemplateParser:
    """PPT模板解析器"""

    def __init__(self, template_path: str):
        self.template_path = template_path
        self.presentation = Presentation(template_path)
        self.placeholder_patterns = [
            r'\{\{(.+?)\}\}',  # {{title}}
            r'\[(.+?)\]',       # [content]
            r'<(.+?)>',         # <date>
            r'/(.+?)/',         # /CONTENTS
        ]

    def parse(self) -> TemplateInfo:
        """
        解析PPT模板

        Returns:
        - TemplateInfo: 模板信息对象
        """
        slide_infos = []
        all_placeholders = []
        layout_count = {}

        for slide_idx, slide in enumerate(self.presentation.slides, 1):
            layout_name = slide.slide_layout.name
            layout_count[layout_name] = layout_count.get(layout_name, 0) + 1

            slide_info = self._parse_slide(slide, slide_idx)
            slide_infos.append(slide_info)
            all_placeholders.extend(slide_info.placeholders)

        template_info = TemplateInfo(
            template_path=self.template_path,
            total_slides=len(self.presentation.slides),
            slide_width=self.presentation.slide_width,
            slide_height=self.presentation.slide_height,
            layouts=list(layout_count.keys()),
            slide_infos=slide_infos,
            all_placeholders=all_placeholders
        )

        return template_info

    def _parse_slide(self, slide, slide_index: int) -> SlideLayoutInfo:
        """
        解析单个幻灯片

        Parameters:
        - slide: pptx slide对象
        - slide_index: 幻灯片索引

        Returns:
        - SlideLayoutInfo: 幻灯片布局信息
        """
        text_shapes = []
        picture_shapes = []
        table_shapes = []
        placeholders = []

        for shape_idx, shape in enumerate(slide.shapes):
            if not self._is_content_container(shape):
                continue

            shape_info = {
                'index': shape_idx,
                'name': shape.name if hasattr(shape, 'name') else '',
                'type': shape.shape_type,
                'left': shape.left if hasattr(shape, 'left') else 0,
                'top': shape.top if hasattr(shape, 'top') else 0,
                'width': shape.width if hasattr(shape, 'width') else 0,
                'height': shape.height if hasattr(shape, 'height') else 0,
            }

            if shape.has_text_frame:
                text_content = self._extract_text_content(shape)
                shape_info['text_content'] = text_content
                text_shapes.append(shape_info)

                for paragraph in shape.text_frame.paragraphs:
                    found_placeholders = self._find_placeholders(paragraph.text)
                    for placeholder in found_placeholders:
                        ph_info = PlaceholderInfo(
                            placeholder=placeholder,
                            slide_index=slide_index,
                            shape_index=shape_idx,
                            shape_name=shape.name,
                            full_text=paragraph.text,
                            position=(shape_info['left'], shape_info['top']),
                            size=(shape_info['width'], shape_info['height'])
                        )
                        placeholders.append(ph_info)

            elif shape.shape_type == 13:
                picture_shapes.append(shape_info)

            elif shape.shape_type == 19:
                table_data = self._extract_table_data(shape)
                shape_info['table_data'] = table_data
                table_shapes.append(shape_info)

        return SlideLayoutInfo(
            layout_name=slide.slide_layout.name,
            slide_index=slide_index,
            text_shapes=text_shapes,
            picture_shapes=picture_shapes,
            table_shapes=table_shapes,
            placeholders=placeholders
        )

    def _is_content_container(self, shape) -> bool:
        """
        检查形状是否为内容容器

        Parameters:
        - shape: pptx shape对象

        Returns:
        - bool: 是否为内容容器
        """
        if not hasattr(shape, 'shape_type'):
            return False

        from pptx.enum.shapes import MSO_SHAPE_TYPE

        if shape.shape_type == MSO_SHAPE_TYPE.TEXT_BOX:
            return True

        if hasattr(shape, 'name') and shape.name:
            name = shape.name.lower()
            if any(keyword in name for keyword in ['content', 'text', 'box', 'title', 'heading', 'paragraph']):
                return True
            if any(keyword in name for keyword in ['decorative', 'background', 'arrow', 'line', 'shape', 'trapezoid']):
                return False

        if hasattr(shape, 'width') and hasattr(shape, 'height'):
            if shape.width < 100000 or shape.height < 50000:
                return False

        if hasattr(shape, 'has_text_frame') and not shape.has_text_frame:
            return False

        return True

    def _extract_text_content(self, shape) -> List[Dict[str, Any]]:
        """
        提取文本内容和样式信息

        Parameters:
        - shape: pptx shape对象

        Returns:
        - List[Dict]: 文本内容列表
        """
        text_content = []

        for paragraph_idx, paragraph in enumerate(shape.text_frame.paragraphs):
            paragraph_info = {
                'index': paragraph_idx,
                'text': paragraph.text,
                'alignment': paragraph.alignment,
                'runs': []
            }

            for run in paragraph.runs:
                run_info = {
                    'text': run.text,
                    'font_name': run.font.name if run.font.name else None,
                    'font_size': run.font.size.pt if run.font.size else None,
                    'bold': run.font.bold if run.font.bold else False,
                    'italic': run.font.italic if run.font.italic else False,
                }

                try:
                    if run.font.color and run.font.color.rgb:
                        run_info['color'] = str(run.font.color.rgb)
                except AttributeError:
                    pass

                paragraph_info['runs'].append(run_info)

            text_content.append(paragraph_info)

        return text_content

    def _extract_table_data(self, shape) -> List[List[str]]:
        """
        提取表格数据

        Parameters:
        - shape: pptx table shape对象

        Returns:
        - List[List[str]]: 表格数据
        """
        table_data = []
        for row in shape.rows:
            row_data = []
            for cell in row.cells:
                row_data.append(cell.text.strip())
            table_data.append(row_data)
        return table_data

    def _find_placeholders(self, text: str) -> List[str]:
        """
        在文本中查找占位符

        Parameters:
        - text: 要搜索的文本

        Returns:
        - List[str]: 找到的占位符列表
        """
        placeholders = []

        if not text or not text.strip():
            return placeholders

        text = text.strip()

        if self._is_url_link(text):
            return placeholders

        for pattern in self.placeholder_patterns:
            matches = re.findall(pattern, text, re.IGNORECASE)
            for match in matches:
                if match and not self._is_url_link(match):
                    placeholders.append(match)

        return placeholders

    def _is_url_link(self, text: str) -> bool:
        """
        检查文本是否为URL链接

        Parameters:
        - text: 要检查的文本

        Returns:
        - bool: 是否为URL链接
        """
        if not text:
            return False

        url_patterns = [
            r'^https?://',
            r'^www\.',
            r'^ftp://',
            r'^file://',
        ]

        for pattern in url_patterns:
            if re.match(pattern, text, re.IGNORECASE):
                return True

        return False

    def get_placeholder_by_name(self, placeholder_name: str) -> Optional[PlaceholderInfo]:
        """
        根据占位符名称获取占位符信息

        Parameters:
        - placeholder_name: 占位符名称

        Returns:
        - Optional[PlaceholderInfo]: 占位符信息，如果不存在则返回None
        """
        for ph in self.parse().all_placeholders:
            if ph.placeholder.lower() == placeholder_name.lower():
                return ph
        return None

    def get_slides_by_layout(self, layout_name: str) -> List[SlideLayoutInfo]:
        """
        根据布局名称获取幻灯片信息

        Parameters:
        - layout_name: 布局名称

        Returns:
        - List[SlideLayoutInfo]: 幻灯片信息列表
        """
        template_info = self.parse()
        return [slide for slide in template_info.slide_infos if slide.layout_name == layout_name]

    def get_title_slide(self) -> Optional[SlideLayoutInfo]:
        """
        获取标题幻灯片

        Returns:
        - Optional[SlideLayoutInfo]: 标题幻灯片信息，如果不存在则返回None
        """
        title_layouts = ['标题幻灯片', 'Title Slide', 'Title']
        for layout_name in title_layouts:
            slides = self.get_slides_by_layout(layout_name)
            if slides:
                return slides[0]
        return None

    def get_content_slides(self) -> List[SlideLayoutInfo]:
        """
        获取内容幻灯片列表

        Returns:
        - List[SlideLayoutInfo]: 内容幻灯片信息列表
        """
        template_info = self.parse()
        content_slides = []

        for slide in template_info.slide_infos:
            if slide.layout_name not in ['标题幻灯片', 'Title Slide', 'Title']:
                content_slides.append(slide)

        return content_slides

    def validate_template(self) -> Dict[str, Any]:
        """
        验证模板的完整性和可用性

        Returns:
        - Dict[str, Any]: 验证结果，包含以下字段：
            - is_valid: bool - 模板是否有效
            - errors: List[str] - 错误列表
            - warnings: List[str] - 警告列表
            - score: float - 模板质量评分 (0-100)
        """
        validation_result = {
            'is_valid': True,
            'errors': [],
            'warnings': [],
            'score': 100
        }

        try:
            template_info = self.parse()

            if template_info.total_slides == 0:
                validation_result['errors'].append('模板不包含任何幻灯片')
                validation_result['is_valid'] = False
                validation_result['score'] -= 50

            title_slide = self.get_title_slide()
            if not title_slide:
                validation_result['warnings'].append('模板缺少标题幻灯片布局')
                validation_result['score'] -= 10

            content_slides = self.get_content_slides()
            if not content_slides:
                validation_result['warnings'].append('模板缺少内容幻灯片布局')
                validation_result['score'] -= 10

            if len(template_info.layouts) < 3:
                validation_result['warnings'].append(f'模板布局类型较少（{len(template_info.layouts)}种），建议增加更多布局类型')
                validation_result['score'] -= 5

            if not template_info.all_placeholders:
                validation_result['warnings'].append('模板未包含任何占位符，内容替换功能将受限')
                validation_result['score'] -= 15

            required_placeholders = ['title', 'content']
            found_placeholders = [ph.placeholder.lower() for ph in template_info.all_placeholders]

            for required in required_placeholders:
                if required not in found_placeholders:
                    validation_result['warnings'].append(f'模板缺少推荐的占位符: {required}')
                    validation_result['score'] -= 5

            url_placeholders = [ph for ph in template_info.all_placeholders if self._is_url_link(ph.placeholder)]
            if url_placeholders:
                validation_result['warnings'].append(f'模板包含{len(url_placeholders)}个URL链接占位符，可能影响内容识别')

            for slide_info in template_info.slide_infos:
                if not slide_info.text_shapes:
                    validation_result['warnings'].append(f'幻灯片 #{slide_info.slide_index} 不包含任何文本形状')
                    validation_result['score'] -= 2

            validation_result['score'] = max(0, validation_result['score'])

        except Exception as e:
            validation_result['errors'].append(f'模板解析失败: {str(e)}')
            validation_result['is_valid'] = False
            validation_result['score'] = 0

        return validation_result

    def get_template_quality_report(self) -> Dict[str, Any]:
        """
        获取模板质量报告

        Returns:
        - Dict[str, Any]: 质量报告，包含以下字段：
            - total_slides: int - 幻灯片总数
            - layout_types: List[str] - 布局类型列表
            - placeholder_count: int - 占位符总数
            - placeholder_types: Dict[str, int] - 各类占位符数量
            - text_shapes_count: int - 文本形状总数
            - picture_shapes_count: int - 图片形状总数
            - table_shapes_count: int - 表格形状总数
        """
        template_info = self.parse()

        placeholder_types = {}
        for ph in template_info.all_placeholders:
            ph_type = ph.placeholder.lower()
            placeholder_types[ph_type] = placeholder_types.get(ph_type, 0) + 1

        text_shapes_count = sum(len(slide.text_shapes) for slide in template_info.slide_infos)
        picture_shapes_count = sum(len(slide.picture_shapes) for slide in template_info.slide_infos)
        table_shapes_count = sum(len(slide.table_shapes) for slide in template_info.slide_infos)

        return {
            'total_slides': template_info.total_slides,
            'layout_types': template_info.layouts,
            'placeholder_count': len(template_info.all_placeholders),
            'placeholder_types': placeholder_types,
            'text_shapes_count': text_shapes_count,
            'picture_shapes_count': picture_shapes_count,
            'table_shapes_count': table_shapes_count
        }
