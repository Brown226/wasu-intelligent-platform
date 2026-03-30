from typing import Dict, Any, Optional
from pptx import Presentation
from pptx.util import Pt
import re


class PlaceholderReplacer:
    """占位符替换器"""

    def __init__(self, presentation: Presentation):
        self.presentation = presentation
        self.placeholder_patterns = [
            (r'\{\{(.+?)\}\}', 1),  # {{title}}
            (r'\[(.+?)\]', 1),       # [content]
            (r'<(.+?)>', 1),         # <date>
            (r'/(.+?)/', 1),         # /CONTENTS
        ]

    def replace_placeholders(self, replacements: Dict[str, str]) -> int:
        """
        替换所有占位符

        Parameters:
        - replacements: 占位符到替换内容的映射字典

        Returns:
        - int: 成功替换的占位符数量
        """
        replaced_count = 0

        for slide in self.presentation.slides:
            for shape in slide.shapes:
                if shape.has_text_frame:
                    replaced_count += self._replace_in_text_frame(shape, replacements)

        return replaced_count

    def _replace_in_text_frame(self, shape, replacements: Dict[str, str]) -> int:
        """
        在文本框中替换占位符

        Parameters:
        - shape: pptx shape对象
        - replacements: 占位符到替换内容的映射字典

        Returns:
        - int: 成功替换的占位符数量
        """
        replaced_count = 0

        for paragraph in shape.text_frame.paragraphs:
            original_text = paragraph.text

            for pattern, group_index in self.placeholder_patterns:
                def replace_match(match):
                    placeholder_name = match.group(group_index).strip()
                    if placeholder_name.lower() in [k.lower() for k in replacements.keys()]:
                        for key in replacements.keys():
                            if key.lower() == placeholder_name.lower():
                                return replacements[key]
                    return match.group(0)

                new_text = re.sub(pattern, replace_match, original_text, flags=re.IGNORECASE)

                if new_text != original_text:
                    self._replace_paragraph_text(paragraph, new_text)
                    replaced_count += 1
                    break

        return replaced_count

    def _replace_paragraph_text(self, paragraph, new_text: str):
        """
        替换段落文本，保持原有样式

        Parameters:
        - paragraph: pptx paragraph对象
        - new_text: 新文本
        """
        if not paragraph.runs:
            paragraph.text = new_text
            return

        first_run = paragraph.runs[0]
        first_run.text = new_text

        for run in paragraph.runs[1:]:
            run.text = ''

    def replace_placeholder_in_slide(self, slide_index: int, placeholder_name: str, replacement: str) -> bool:
        """
        在指定幻灯片中替换单个占位符

        Parameters:
        - slide_index: 幻灯片索引（从1开始）
        - placeholder_name: 占位符名称
        - replacement: 替换内容

        Returns:
        - bool: 是否成功替换
        """
        if slide_index < 1 or slide_index > len(self.presentation.slides):
            return False

        slide = self.presentation.slides[slide_index - 1]

        for shape in slide.shapes:
            if shape.has_text_frame:
                for paragraph in shape.text_frame.paragraphs:
                    for pattern, group_index in self.placeholder_patterns:
                        matches = list(re.finditer(pattern, paragraph.text, re.IGNORECASE))
                        for match in matches:
                            found_placeholder = match.group(group_index).strip()
                            if found_placeholder.lower() == placeholder_name.lower():
                                new_text = paragraph.text[:match.start()] + replacement + paragraph.text[match.end():]
                                self._replace_paragraph_text(paragraph, new_text)
                                return True

        return False

    def replace_placeholder_by_name(self, placeholder_name: str, replacement: str) -> int:
        """
        在所有幻灯片中替换指定名称的占位符

        Parameters:
        - placeholder_name: 占位符名称
        - replacement: 替换内容

        Returns:
        - int: 成功替换的次数
        """
        replaced_count = 0

        for slide_index in range(1, len(self.presentation.slides) + 1):
            if self.replace_placeholder_in_slide(slide_index, placeholder_name, replacement):
                replaced_count += 1

        return replaced_count

    def clear_placeholder(self, placeholder_name: str) -> int:
        """
        清除指定名称的占位符（替换为空字符串）

        Parameters:
        - placeholder_name: 占位符名称

        Returns:
        - int: 成功清除的次数
        """
        return self.replace_placeholder_by_name(placeholder_name, '')

    def get_all_placeholders(self) -> Dict[str, list]:
        """
        获取所有占位符及其位置

        Returns:
        - Dict[str, list]: 占位符字典，key为占位符名称，value为位置列表
        """
        placeholders = {}

        for slide_index, slide in enumerate(self.presentation.slides, 1):
            for shape in slide.shapes:
                if shape.has_text_frame:
                    for paragraph in shape.text_frame.paragraphs:
                        for pattern, group_index in self.placeholder_patterns:
                            matches = re.finditer(pattern, paragraph.text, re.IGNORECASE)
                            for match in matches:
                                placeholder_name = match.group(group_index).strip()
                                if placeholder_name not in placeholders:
                                    placeholders[placeholder_name] = []
                                placeholders[placeholder_name].append({
                                    'slide_index': slide_index,
                                    'shape_name': shape.name,
                                    'full_text': paragraph.text,
                                    'position': match.span()
                                })

        return placeholders

    def replace_with_style_preservation(self, replacements: Dict[str, str]) -> int:
        """
        替换占位符，尽可能保持原有样式

        Parameters:
        - replacements: 占位符到替换内容的映射字典

        Returns:
        - int: 成功替换的占位符数量
        """
        replaced_count = 0

        for slide in self.presentation.slides:
            for shape in slide.shapes:
                if shape.has_text_frame:
                    replaced_count += self._replace_with_style_preservation(shape, replacements)

        return replaced_count

    def _replace_with_style_preservation(self, shape, replacements: Dict[str, str]) -> int:
        """
        在文本框中替换占位符，保持样式

        Parameters:
        - shape: pptx shape对象
        - replacements: 占位符到替换内容的映射字典

        Returns:
        - int: 成功替换的占位符数量
        """
        replaced_count = 0

        for paragraph in shape.text_frame.paragraphs:
            runs = list(paragraph.runs)
            if not runs:
                continue

            for pattern, group_index in self.placeholder_patterns:
                for run in runs:
                    matches = list(re.finditer(pattern, run.text, re.IGNORECASE))
                    if not matches:
                        continue

                    for match in reversed(matches):
                        placeholder_name = match.group(group_index).strip()
                        replacement = None

                        for key in replacements.keys():
                            if key.lower() == placeholder_name.lower():
                                replacement = replacements[key]
                                break

                        if replacement is not None:
                            before_text = run.text[:match.start()]
                            after_text = run.text[match.end():]

                            if before_text:
                                run.text = before_text
                            else:
                                run.text = ''

                            if replacement:
                                new_run = paragraph.add_run(replacement)
                                new_run.font.name = run.font.name
                                new_run.font.size = run.font.size
                                new_run.font.bold = run.font.bold
                                new_run.font.italic = run.font.italic
                                try:
                                    if run.font.color and run.font.color.rgb:
                                        new_run.font.color.rgb = run.font.color.rgb
                                except AttributeError:
                                    pass

                            if after_text:
                                after_run = paragraph.add_run(after_text)
                                after_run.font.name = run.font.name
                                after_run.font.size = run.font.size
                                after_run.font.bold = run.font.bold
                                after_run.font.italic = run.font.italic
                                try:
                                    if run.font.color and run.font.color.rgb:
                                        after_run.font.color.rgb = run.font.color.rgb
                                except AttributeError:
                                    pass

                            replaced_count += 1

        return replaced_count
