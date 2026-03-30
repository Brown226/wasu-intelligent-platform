"""
Template Semantic Analyzer - Enhanced template analysis for AI-driven content generation

This module extends the existing template parser to extract semantic information
from PPT templates, enabling AI to understand template structure and generate
appropriate content.
"""
from typing import List, Dict, Any, Optional
from dataclasses import dataclass, field
from enum import Enum
import re

from .template_parser import TemplateParser, TemplateInfo, SlideLayoutInfo, PlaceholderInfo


class SemanticRole(Enum):
    """Semantic roles for placeholders and shapes"""
    TITLE = "title"
    SUBTITLE = "subtitle"
    HEADING = "heading"
    CONTENT = "content"
    LIST = "list"
    IMAGE = "image"
    TABLE = "table"
    FOOTER = "footer"
    DATE = "date"
    AUTHOR = "author"
    AGENDA = "agenda"
    SUMMARY = "summary"
    UNKNOWN = "unknown"


class ContentType(Enum):
    """Content type categories"""
    INTRODUCTION = "introduction"
    OVERVIEW = "overview"
    DETAILS = "details"
    SUMMARY = "summary"
    CONCLUSION = "conclusion"
    DATA = "data"
    EXAMPLE = "example"


@dataclass
class SemanticPlaceholder:
    """Enhanced placeholder with semantic information"""
    original_placeholder: str
    semantic_role: SemanticRole
    expected_content_type: ContentType
    max_length: int
    style_hints: Dict[str, Any]
    position_hints: Dict[str, Any]

    def to_dict(self) -> Dict[str, Any]:
        """Convert to dictionary for JSON serialization"""
        return {
            "original_placeholder": self.original_placeholder,
            "semantic_role": self.semantic_role.value,
            "expected_content_type": self.expected_content_type.value,
            "max_length": self.max_length,
            "style_hints": self.style_hints,
            "position_hints": self.position_hints
        }


@dataclass
class SlideSemanticInfo:
    """Semantic information about a slide"""
    slide_index: int
    layout_name: str
    semantic_purpose: str  # e.g., "title", "section_header", "content", "summary"
    content_capacity: Dict[str, int]  # max chars for each role
    placeholders: List[SemanticPlaceholder]
    visual_hierarchy: List[Dict[str, Any]]
    suggested_content: Optional[str] = None

    def to_dict(self) -> Dict[str, Any]:
        """Convert to dictionary for JSON serialization"""
        return {
            "slide_index": self.slide_index,
            "layout_name": self.layout_name,
            "semantic_purpose": self.semantic_purpose,
            "content_capacity": self.content_capacity,
            "placeholders": [p.to_dict() for p in self.placeholders],
            "visual_hierarchy": self.visual_hierarchy,
            "suggested_content": self.suggested_content
        }


@dataclass
class TemplateSemanticAnalysis:
    """Complete semantic analysis of a template"""
    template_path: str
    total_slides: int
    slide_semantics: List[SlideSemanticInfo]
    content_structure: Dict[str, Any]  # Expected document structure
    theme_attributes: Dict[str, Any]  # Color scheme, fonts, etc.
    recommended_content_outline: List[Dict[str, Any]]

    def to_dict(self) -> Dict[str, Any]:
        """Convert to dictionary for JSON serialization"""
        return {
            "template_path": self.template_path,
            "total_slides": self.total_slides,
            "slide_semantics": [s.to_dict() for s in self.slide_semantics],
            "content_structure": self.content_structure,
            "theme_attributes": self.theme_attributes,
            "recommended_content_outline": self.recommended_content_outline
        }


class TemplateSemanticAnalyzer:
    """
    Analyzes PPT templates to extract semantic information.

    This class extends the basic TemplateParser to provide:
    - Semantic role identification for each placeholder
    - Slide purpose inference (title, content, summary, etc.)
    - Content capacity estimation
    - Theme and style extraction
    - Recommended content outline generation
    """

    # Keywords for identifying slide purposes
    TITLE_KEYWORDS = ['title', 'cover', '封面', '标题', 'titel', 'titel']
    SECTION_KEYWORDS = ['section', 'divider', 'separator', '章节', '分隔', 'section']
    AGENDA_KEYWORDS = ['agenda', 'contents', 'toc', '目录', '概览', 'overview']
    SUMMARY_KEYWORDS = ['summary', 'conclusion', '总结', '结论', '结尾']
    CONTENT_KEYWORDS = ['content', 'blank', '内容', '空白']
    THANK_YOU_KEYWORDS = ['thank', 'qa', 'q&a', 'end', '结束', '谢谢', '感谢']

    # Keywords for identifying placeholder roles
    PLACEHOLDER_ROLE_PATTERNS = {
        SemanticRole.TITLE: [r'title', r'titel', r'heading', r'headline', r'主标题', r'标题', r'题目'],
        SemanticRole.SUBTITLE: [r'subtitle', r'subheading', r'副标题', r'subtitle'],
        SemanticRole.HEADING: [r'heading', r'section', r'章节标题', r'heading'],
        SemanticRole.CONTENT: [r'content', r'text', r'body', r'内容', r'正文', r'text'],
        SemanticRole.LIST: [r'list', r'bullet', r'item', r'列表', r'条目', r'list'],
        SemanticRole.IMAGE: [r'image', r'picture', r'photo', r'图', r'图片', r'image'],
        SemanticRole.TABLE: [r'table', r'chart', r'graph', r'表格', r'图表', r'table'],
        SemanticRole.FOOTER: [r'footer', r'页脚', r'footer'],
        SemanticRole.DATE: [r'date', r'time', r'日期', r'时间', r'datum'],
        SemanticRole.AUTHOR: [r'author', r'speaker', r'name', r'演讲者', r'作者', r'姓名'],
        SemanticRole.AGENDA: [r'agenda', r'contents', r'目录', r'agenda'],
        SemanticRole.SUMMARY: [r'summary', r'conclusion', r'总结', r'summary'],
    }

    def __init__(self, template_path: str):
        """
        Initialize the analyzer.

        Args:
            template_path: Path to the PPT template file
        """
        self.template_path = template_path
        self.template_parser = TemplateParser(template_path)

    def analyze(self) -> TemplateSemanticAnalysis:
        """
        Perform comprehensive semantic analysis of the template.

        Returns:
            TemplateSemanticAnalysis: Complete semantic analysis
        """
        template_info = self.template_parser.parse()

        # Analyze each slide
        slide_semantics = []
        for slide_info in template_info.slide_infos:
            slide_sem = self._analyze_slide_semantics(slide_info)
            slide_semantics.append(slide_sem)

        # Infer overall document structure
        content_structure = self._infer_content_structure(slide_semantics)

        # Extract theme attributes
        theme_attributes = self._extract_theme_attributes(template_info)

        # Generate recommended content outline
        recommended_outline = self._generate_content_outline(slide_semantics)

        return TemplateSemanticAnalysis(
            template_path=self.template_path,
            total_slides=template_info.total_slides,
            slide_semantics=slide_semantics,
            content_structure=content_structure,
            theme_attributes=theme_attributes,
            recommended_content_outline=recommended_outline
        )

    def _analyze_slide_semantics(self, slide_info: SlideLayoutInfo) -> SlideSemanticInfo:
        """
        Analyze semantic meaning of a single slide.

        Args:
            slide_info: SlideLayoutInfo from TemplateParser

        Returns:
            SlideSemanticInfo: Semantic information about the slide
        """
        # Determine the purpose of this slide
        semantic_purpose = self._determine_slide_purpose(slide_info)

        # Analyze placeholders
        semantic_placeholders = []
        content_capacity = {}

        for ph in slide_info.placeholders:
            semantic_ph = self._analyze_placeholder(ph, slide_info)
            semantic_placeholders.append(semantic_ph)

            # Update content capacity
            role = semantic_ph.semantic_role.value
            if role not in content_capacity:
                content_capacity[role] = 0
            content_capacity[role] += semantic_ph.max_length

        # Determine visual hierarchy
        visual_hierarchy = self._analyze_visual_hierarchy(slide_info)

        return SlideSemanticInfo(
            slide_index=slide_info.slide_index,
            layout_name=slide_info.layout_name,
            semantic_purpose=semantic_purpose,
            content_capacity=content_capacity,
            placeholders=semantic_placeholders,
            visual_hierarchy=visual_hierarchy
        )

    def _determine_slide_purpose(self, slide_info: SlideLayoutInfo) -> str:
        """
        Determine the semantic purpose of a slide.

        Args:
            slide_info: SlideLayoutInfo to analyze

        Returns:
            str: Purpose identifier (title, section_header, content, etc.)
        """
        layout_name_lower = slide_info.layout_name.lower()

        # Check title slide
        if any(kw in layout_name_lower for kw in self.TITLE_KEYWORDS):
            if slide_info.slide_index == 1:
                return "title"
            return "section_title"

        # Check section/divider slides
        if any(kw in layout_name_lower for kw in self.SECTION_KEYWORDS):
            return "section_header"

        # Check agenda slides
        if any(kw in layout_name_lower for kw in self.AGENDA_KEYWORDS):
            return "agenda"

        # Check summary/conclusion slides
        if any(kw in layout_name_lower for kw in self.SUMMARY_KEYWORDS):
            return "summary"

        # Check thank you/ending slides
        if any(kw in layout_name_lower for kw in self.THANK_YOU_KEYWORDS):
            return "closing"

        # Check placeholder names for hints
        placeholder_names = [ph.placeholder.lower() for ph in slide_info.placeholders]
        if any(kw in ' '.join(placeholder_names) for kw in self.AGENDA_KEYWORDS):
            return "agenda"

        # Determine by content structure
        text_shapes_count = len(slide_info.text_shapes)
        if text_shapes_count >= 3:
            return "content_detailed"
        elif text_shapes_count == 2:
            return "content_standard"
        elif text_shapes_count == 1:
            return "content_simple"

        return "content"

    def _analyze_placeholder(
        self,
        placeholder: PlaceholderInfo,
        slide_info: SlideLayoutInfo
    ) -> SemanticPlaceholder:
        """
        Analyze a placeholder to determine its semantic role.

        Args:
            placeholder: PlaceholderInfo from TemplateParser
            slide_info: Parent slide info

        Returns:
            SemanticPlaceholder: Enhanced placeholder with semantic info
        """
        # Determine semantic role
        semantic_role = self._determine_placeholder_role(placeholder)

        # Determine expected content type
        content_type = self._determine_content_type(semantic_role)

        # Estimate max length based on size
        max_length = self._estimate_max_length(placeholder)

        # Extract style hints
        style_hints = self._extract_style_hints(placeholder)

        # Extract position hints
        position_hints = {
            "left": placeholder.position[0],
            "top": placeholder.position[1],
            "width": placeholder.size[0],
            "height": placeholder.size[1],
            "center": placeholder.size[0] > 5000000  # Wide placeholder might be centered
        }

        return SemanticPlaceholder(
            original_placeholder=placeholder.placeholder,
            semantic_role=semantic_role,
            expected_content_type=content_type,
            max_length=max_length,
            style_hints=style_hints,
            position_hints=position_hints
        )

    def _determine_placeholder_role(self, placeholder: PlaceholderInfo) -> SemanticRole:
        """
        Determine the semantic role of a placeholder based on its name and context.

        Args:
            placeholder: PlaceholderInfo to analyze

        Returns:
            SemanticRole: Determined role
        """
        placeholder_lower = placeholder.placeholder.lower()

        # Check each role pattern
        for role, patterns in self.PLACEHOLDER_ROLE_PATTERNS.items():
            for pattern in patterns:
                if pattern in placeholder_lower:
                    return role

        # Try to infer from position and size
        width, height = placeholder.size
        if width > 5000000 and height < 600000:
            return SemanticRole.TITLE  # Wide and short = title
        elif width > 4000000 and height < 1000000:
            return SemanticRole.SUBTITLE
        elif width < 3000000 and height < 500000:
            return SemanticRole.FOOTER

        return SemanticRole.UNKNOWN

    def _determine_content_type(self, role: SemanticRole) -> ContentType:
        """
        Determine expected content type based on semantic role.

        Args:
            role: SemanticRole of the placeholder

        Returns:
            ContentType: Expected content type
        """
        mapping = {
            SemanticRole.TITLE: ContentType.INTRODUCTION,
            SemanticRole.SUBTITLE: ContentType.INTRODUCTION,
            SemanticRole.HEADING: ContentType.OVERVIEW,
            SemanticRole.CONTENT: ContentType.DETAILS,
            SemanticRole.LIST: ContentType.DETAILS,
            SemanticRole.SUMMARY: ContentType.SUMMARY,
            SemanticRole.AGENDA: ContentType.OVERVIEW,
        }
        return mapping.get(role, ContentType.DETAILS)

    def _estimate_max_length(self, placeholder: PlaceholderInfo) -> int:
        """
        Estimate maximum character count for a placeholder based on its size.

        Args:
            placeholder: PlaceholderInfo

        Returns:
            int: Estimated maximum character count
        """
        width, height = placeholder.size

        # Rough estimation: ~10 chars per 100,000 units width, ~1.5 lines per 100,000 units height
        # These are empirical values that may need adjustment
        avg_char_width = 10000  # EMU units per character
        avg_line_height = 20000  # EMU units per line

        chars_per_line = max(1, width // avg_char_width)
        lines = max(1, height // avg_line_height)

        # Account for padding and margins
        effective_chars = int(chars_per_line * lines * 0.8)

        return min(effective_chars, 500)  # Cap at 500 chars

    def _extract_style_hints(self, placeholder: PlaceholderInfo) -> Dict[str, Any]:
        """
        Extract style hints from placeholder context.

        Args:
            placeholder: PlaceholderInfo

        Returns:
            Dict with style hints
        """
        return {
            "is_large": placeholder.size[1] > 800000,
            "is_wide": placeholder.size[0] > 5000000,
            "position": "center" if placeholder.size[0] > 5000000 else "left"
        }

    def _analyze_visual_hierarchy(self, slide_info: SlideLayoutInfo) -> List[Dict[str, Any]]:
        """
        Analyze visual hierarchy of elements on the slide.

        Args:
            slide_info: SlideLayoutInfo

        Returns:
            List of dicts describing visual hierarchy
        """
        hierarchy = []

        # Sort text shapes by position (top to bottom, left to right)
        sorted_shapes = sorted(
            slide_info.text_shapes,
            key=lambda s: (s.get('top', 0), s.get('left', 0))
        )

        for i, shape in enumerate(sorted_shapes):
            hierarchy.append({
                "index": i,
                "type": "text",
                "position": {"top": shape.get('top', 0), "left": shape.get('left', 0)},
                "size": {"width": shape.get('width', 0), "height": shape.get('height', 0)},
                "level": self._determine_hierarchy_level(shape, i)
            })

        return hierarchy

    def _determine_hierarchy_level(self, shape: Dict[str, Any], index: int) -> int:
        """
        Determine visual hierarchy level of a shape.

        Args:
            shape: Shape dictionary
            index: Position index

        Returns:
            int: Hierarchy level (0 = highest/prominent)
        """
        # First element is usually title
        if index == 0:
            return 0

        # Large elements are higher in hierarchy
        height = shape.get('height', 0)
        if height > 600000:
            return 0
        elif height > 400000:
            return 1
        else:
            return 2

    def _infer_content_structure(self, slide_semantics: List[SlideSemanticInfo]) -> Dict[str, Any]:
        """
        Infer expected document structure from template semantics.

        Args:
            slide_semantics: List of SlideSemanticInfo

        Returns:
            Dict describing content structure
        """
        structure = {
            "has_title": False,
            "has_agenda": False,
            "content_sections": [],
            "has_summary": False,
            "has_closing": False,
            "total_content_slides": 0
        }

        for slide in slide_semantics:
            if slide.semantic_purpose == "title":
                structure["has_title"] = True
            elif slide.semantic_purpose == "agenda":
                structure["has_agenda"] = True
            elif slide.semantic_purpose == "closing":
                structure["has_closing"] = True
            elif slide.semantic_purpose == "summary":
                structure["has_summary"] = True
            elif slide.semantic_purpose.startswith("content"):
                structure["content_sections"].append({
                    "slide_index": slide.slide_index,
                    "layout": slide.layout_name,
                    "capacity": slide.content_capacity
                })
                structure["total_content_slides"] += 1

        return structure

    def _extract_theme_attributes(self, template_info: TemplateInfo) -> Dict[str, Any]:
        """
        Extract visual theme attributes from template.

        Args:
            template_info: TemplateInfo from TemplateParser

        Returns:
            Dict with theme attributes
        """
        return {
            "slide_width": template_info.slide_width,
            "slide_height": template_info.slide_height,
            "aspect_ratio": "16:9" if template_info.slide_width / template_info.slide_height > 1.5 else "4:3",
            "total_layouts": len(template_info.layouts),
            "available_layouts": template_info.layouts
        }

    def _generate_content_outline(self, slide_semantics: List[SlideSemanticInfo]) -> List[Dict[str, Any]]:
        """
        Generate recommended content outline based on template structure.

        Args:
            slide_semantics: List of SlideSemanticInfo

        Returns:
            List of dicts with content recommendations
        """
        outline = []

        for slide in slide_semantics:
            recommendation = {
                "slide_index": slide.slide_index,
                "purpose": slide.semantic_purpose,
                "suggested_content": self._get_suggested_content(slide),
                "content_hints": self._get_content_hints(slide)
            }
            outline.append(recommendation)

        return outline

    def _get_suggested_content(self, slide: SlideSemanticInfo) -> str:
        """Get suggested content description for a slide."""
        suggestions = {
            "title": "Main presentation title and subtitle",
            "section_header": "Section title and brief description",
            "agenda": "Table of contents or overview of topics",
            "content": "Main content with bullet points or paragraphs",
            "content_detailed": "Detailed content with multiple sections",
            "content_standard": "Standard content layout",
            "content_simple": "Simple single-message content",
            "summary": "Key takeaways and conclusions",
            "closing": "Thank you message and contact information"
        }
        return suggestions.get(slide.semantic_purpose, "Content based on slide purpose")

    def _get_content_hints(self, slide: SlideSemanticInfo) -> Dict[str, Any]:
        """Get content hints for a slide."""
        return {
            "total_capacity": sum(slide.content_capacity.values()),
            "placeholder_count": len(slide.placeholders),
            "main_roles": [p.semantic_role.value for p in slide.placeholders],
            "estimated_reading_time": f"{sum(slide.content_capacity.values()) // 200 + 1} min"
        }
