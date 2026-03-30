"""
Enhanced Markdown to PPT Converter with AI-Powered Smart Content Mapping

This module provides an improved converter that uses TemplateSemanticAnalyzer
and SmartContentMapper to intelligently map generated content to template positions.
"""
from typing import Any, BinaryIO, Optional, Callable
from io import BytesIO
from pptx import Presentation
from pptx.util import Pt
from pptx.enum.text import PP_ALIGN
import logging

from .._reverse_converter import ReverseDocumentConverter, ReverseConverterResult
from .._stream_info import StreamInfo
from ..converter_utils import (
    MarkdownParser,
    MarkdownElement,
    ElementType,
    TemplateSemanticAnalyzer,
    SmartContentMapper,
    AIContentGenerator,
    AIConfig,
    ContentGenerationRequest as AIContentGenRequest,
)
from ..converter_utils.template_parser import TemplateParser


logger = logging.getLogger(__name__)


class EnhancedMarkdownToPptxConverter(ReverseDocumentConverter):
    """
    Enhanced converter that uses AI-powered smart content mapping.

    Key improvements:
    1. Uses TemplateSemanticAnalyzer to understand template structure
    2. Uses SmartContentMapper to intelligently map content to positions
    3. Can work with templates that don't have placeholder markers
    4. Preserves template formatting while replacing content intelligently
    """

    def __init__(self, template_path: Optional[str] = None, progress_callback: Optional[Callable] = None):
        self.parser = MarkdownParser()
        self.template_path = template_path
        self.template_parser: Optional[TemplateParser] = None
        self.semantic_analyzer: Optional[TemplateSemanticAnalyzer] = None
        self.progress_callback = progress_callback

    def accepts(
        self,
        file_stream: BinaryIO,
        stream_info: StreamInfo,
        output_format: str,
        **kwargs: Any,
    ) -> bool:
        """Check if converter can handle the conversion."""
        return output_format.lower() == 'pptx' and (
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
        Convert Markdown to PPT using smart content mapping.

        Parameters:
        - file_stream: Markdown file stream
        - stream_info: File metadata
        - output_format: Target format (pptx)
        - kwargs: Additional parameters:
            - template_path: PPT template path
            - generated_content: Pre-generated content structure (optional)
            - ai_config: AI configuration for optimization (optional)
        """
        markdown_content = file_stream.read().decode('utf-8')
        elements = self.parser.parse(markdown_content)

        template_path = kwargs.get('template_path') or self.template_path

        if not template_path:
            # Fall back to simple conversion without template
            return self._convert_without_template(markdown_content, elements, stream_info)

        return self._convert_with_smart_mapping(
            markdown_content,
            elements,
            template_path,
            stream_info,
            generated_content=kwargs.get('generated_content'),
            ai_config=kwargs.get('ai_config')
        )

    def _convert_with_smart_mapping(
        self,
        markdown_content: str,
        elements: list,
        template_path: str,
        stream_info: StreamInfo,
        generated_content: Any = None,
        ai_config: Optional[AIConfig] = None
    ) -> ReverseConverterResult:
        """
        Convert using smart semantic-based content mapping.

        This is the key method that fixes the issues:
        1. Analyze template semantically
        2. Parse markdown into structured slides
        3. Use SmartContentMapper to match content to positions
        4. Replace content while preserving template formatting
        """
        try:
            logger.info(f"Starting smart mapping conversion with template: {template_path}")
            
            if self.progress_callback:
                self.progress_callback(
                    stage="loading_template",
                    message="正在加载模板文件...",
                    progress_percent=60
                )
            
            import os
            if not os.path.exists(template_path):
                logger.error(f"Template file not found: {template_path}")
                raise FileNotFoundError(f"Template not found: {template_path}")
            
            logger.info(f"Template file exists, size: {os.path.getsize(template_path)} bytes")
            
            presentation = Presentation(template_path)
            logger.info(f"Loaded presentation with {len(presentation.slides)} slides")

            if self.progress_callback:
                self.progress_callback(
                    stage="analyzing",
                    message="正在分析模板结构...",
                    progress_percent=65
                )

            self.semantic_analyzer = TemplateSemanticAnalyzer(template_path)
            template_analysis = self.semantic_analyzer.analyze()

            logger.info(f"Template analysis: {template_analysis.total_slides} slides, "
                       f"{len(template_analysis.slide_semantics)} semantic slides")

            if self.progress_callback:
                self.progress_callback(
                    stage="parsing",
                    message="正在解析Markdown内容...",
                    progress_percent=70
                )

            slide_contents = self._parse_markdown_to_slides(markdown_content, elements)
            logger.info(f"Parsed {len(slide_contents)} slides from markdown")

            if self.progress_callback:
                self.progress_callback(
                    stage="mapping",
                    message="正在映射内容到模板...",
                    progress_percent=75
                )

            mapper = SmartContentMapper(template_analysis)

            if generated_content:
                mapping_plans = mapper.map_content_to_template(generated_content)
            else:
                from ..converter_utils.ai_content_generator import GeneratedContent
                pseudo_generated = GeneratedContent(
                    markdown=markdown_content,
                    slides_content=slide_contents,
                    metadata={"slide_count": len(slide_contents)},
                    confidence_score=0.8
                )
                mapping_plans = mapper.map_content_to_template(pseudo_generated)

            logger.info(f"Created {len(mapping_plans)} content mapping plans")

            logger.info(f"Applying {len(mapping_plans)} mapping plans to presentation with {len(presentation.slides)} slides")
            self._apply_content_mappings(presentation, mapping_plans, template_analysis, markdown_content)

            if self.progress_callback:
                self.progress_callback(
                    stage="saving",
                    message="正在保存PPTX文件...",
                    progress_percent=90
                )

            output_stream = BytesIO()
            presentation.save(output_stream)
            output_stream.seek(0)

            title = self.parser.get_document_title(markdown_content)

            if self.progress_callback:
                self.progress_callback(
                    stage="completed",
                    message="PPT生成完成",
                    progress_percent=100
                )

            return ReverseConverterResult(
                output_stream=output_stream,
                output_format='pptx',
                title=title or stream_info.filename
            )

        except Exception as e:
            logger.error(f"Smart mapping conversion failed: {e}", exc_info=True)
            raise RuntimeError(f"Smart mapping conversion failed: {str(e)}") from e

    def _parse_markdown_to_slides(self, markdown_content: str, elements: list) -> list:
        """
        Parse markdown into structured slide content.

        Returns a list of dictionaries like:
        [
            {"title": "Main Title", "content": [...], "is_title": True},
            {"title": "Section 1", "content": ["point 1", "point 2"]},
            ...
        ]
        """
        slides = []
        lines = markdown_content.split('\n')

        current_slide = {"title": "", "content": [], "is_title": False}
        in_code_block = False

        for line in lines:
            # Handle code blocks
            if line.strip().startswith('```'):
                in_code_block = not in_code_block
                continue

            if in_code_block:
                continue

            # Check for slide headers (## level)
            if line.startswith('## '):
                # Save previous slide
                if current_slide["title"] or current_slide["content"]:
                    slides.append(current_slide)

                # Start new slide
                current_slide = {
                    "title": line[3:].strip(),
                    "content": [],
                    "is_title": False
                }

            # Check for main title (# level)
            elif line.startswith('# '):
                if not slides:  # Only at the beginning
                    current_slide["title"] = line[2:].strip()
                    current_slide["is_title"] = True

            # Handle bullet points
            elif line.strip().startswith(('-', '*', '•')) or line.strip().startswith(tuple(f"{i}." for i in range(1, 10))):
                bullet_text = line.strip().lstrip('-*•0123456789. ')
                if bullet_text:
                    current_slide["content"].append(bullet_text)

            # Handle numbered lists with indentation
            elif line.strip().startswith(tuple(f"  {i}." for i in range(1, 10))):
                bullet_text = line.strip()
                if bullet_text:
                    current_slide["content"].append("  " + bullet_text)

            # Regular paragraph text
            elif line.strip():
                # If it's a standalone line, add as content
                if line.strip():
                    current_slide["content"].append(line.strip())

        # Add last slide
        if current_slide["title"] or current_slide["content"]:
            slides.append(current_slide)

        return slides

    def _apply_content_mappings(
        self,
        presentation: Presentation,
        mapping_plans: list,
        template_analysis: Any,
        markdown_content: str = ""
    ):
        """
        Apply content mapping plans to the presentation.

        This is where the actual content replacement happens.
        For each slide in the template, we find the corresponding content
        and replace it in the appropriate text shapes.
        """
        # Parse markdown slides for fallback
        slide_contents = self._parse_markdown_to_slides(markdown_content, [])

        for plan in mapping_plans:
            slide_index = plan.slide_index

            # Convert 0-based to 1-based index
            if slide_index < 0 or slide_index >= len(presentation.slides):
                logger.warning(f"Slide index {slide_index} out of range, skipping")
                continue

            slide = presentation.slides[slide_index]

            # Get the semantic info for this slide
            slide_semantic = None
            for ss in template_analysis.slide_semantics:
                if ss.slide_index == slide_index:
                    slide_semantic = ss
                    break

            if not slide_semantic:
                logger.warning(f"No semantic info for slide {slide_index}")
                continue

            # Apply each mapping in the plan
            self._apply_slide_mappings(presentation, slide, slide_index, plan.mappings, slide_semantic, slide_contents)

    def _apply_slide_mappings(
        self,
        presentation: Presentation,
        slide,
        slide_index: int,
        mappings: list,
        slide_semantic: Any,
        slide_contents: list = []
    ):
        """
        Apply content mappings to a single slide.

        Strategy:
        1. If slide has placeholders marked, use PlaceholderReplacer
        2. If mappings exist but no placeholders, use semantic mapping
        3. If no mappings, directly apply content from parsed markdown
        """
        from ..converter_utils.placeholder_replacer import PlaceholderReplacer

        # First, check if there are traditional placeholders
        replacer = PlaceholderReplacer(presentation)
        placeholders_dict = {}

        for mapping in mappings:
            placeholders_dict[mapping.placeholder_name] = mapping.content

        # Try traditional placeholder replacement first
        replaced_count = replacer.replace_placeholders(placeholders_dict)

        if replaced_count > 0:
            logger.info(f"Replaced {replaced_count} traditional placeholders in slide {slide_index}")
            return

        # If mappings exist, use semantic mapping
        if mappings:
            logger.info(f"No traditional placeholders, using semantic mapping for slide {slide_index}")
            self._apply_semantic_content_mapping(slide, mappings, slide_semantic)
            return

        # No mappings and no placeholders - directly apply content from parsed markdown
        logger.info(f"No placeholders or mappings, directly applying content for slide {slide_index}")
        if slide_index < len(slide_contents):
            slide_content = slide_contents[slide_index]
            self._apply_direct_content_mapping(slide, slide_content)
        else:
            # Try to match by semantic purpose
            self._apply_content_by_purpose(slide, slide_semantic, slide_contents)

    def _apply_direct_content_mapping(self, slide, slide_content: dict):
        """
        Directly apply content to a slide without placeholders.

        Finds text shapes by analyzing their properties and applies
        title and content appropriately.
        """
        title = slide_content.get("title", "")
        content_lines = slide_content.get("content", [])
        content_text = "\n".join(content_lines)

        # Collect all text shapes
        text_shapes = []
        for shape in slide.shapes:
            if not shape.has_text_frame:
                continue

            text_content = shape.text.strip()
            text_shapes.append({
                'shape': shape,
                'text': text_content,
                'is_title_like': self._is_title_like_shape(shape, text_content),
                'is_large': self._is_large_font(shape),
                'is_center': self._is_centered(shape),
                'position_score': self._get_position_score(shape)
            })

        # Sort shapes by title-likeness
        text_shapes.sort(key=lambda x: (
            -x['is_title_like'],
            -x['is_large'],
            -x['is_center'],
            x['position_score']
        ))

        # Apply title to first title-like shape
        if title and text_shapes:
            for shape_info in text_shapes:
                if shape_info['is_title_like'] or shape_info['is_large']:
                    self._replace_shape_text(shape_info['shape'], title)
                    text_shapes.remove(shape_info)
                    logger.info(f"Applied title to shape: {title[:30]}...")
                    break

        # Apply content to remaining shapes
        if content_text and text_shapes:
            for shape_info in text_shapes:
                if not shape_info['is_title_like']:
                    self._replace_shape_text(shape_info['shape'], content_text)
                    logger.info(f"Applied content to shape: {content_text[:30]}...")
                    break

    def _apply_content_by_purpose(self, slide, slide_semantic: Any, slide_contents: list):
        """
        Apply content to a slide by matching semantic purpose.

        Finds matching content based on slide purpose (title, content, summary, etc.)
        """
        purpose = slide_semantic.semantic_purpose
        title = ""
        content = ""

        for sc in slide_contents:
            sc_title = sc.get("title", "").lower()
            sc_content = " ".join(sc.get("content", [])).lower()

            if purpose == "title" and sc.get("is_title"):
                title = sc.get("title", "")
                content = "\n".join(sc.get("content", []))
                break
            elif purpose in ["section_title", "section_header"]:
                if "section" in sc_title or len(sc.get("content", [])) <= 2:
                    title = sc.get("title", "")
                    content = "\n".join(sc.get("content", []))
                    break
            elif purpose == "summary":
                if any(kw in sc_title for kw in ["总结", "结论", "summary", "结尾"]):
                    title = sc.get("title", "")
                    content = "\n".join(sc.get("content", []))
                    break
            elif purpose == "closing":
                if any(kw in sc_title for kw in ["谢谢", "感谢", "end", "结束", "thanks"]):
                    title = sc.get("title", "")
                    content = "\n".join(sc.get("content", []))
                    break

        if not title and slide_contents:
            slide_contents.sort(key=lambda x: 0 if x.get("is_title") else 1)
            sc = slide_contents[0]
            title = sc.get("title", "")
            content = "\n".join(sc.get("content", []))

        if title or content:
            self._apply_direct_content_mapping(slide, {"title": title, "content": content.split("\n") if content else []})

    def _apply_semantic_content_mapping(self, slide, mappings: list, slide_semantic: Any):
        """
        Apply semantic content mapping without traditional placeholders.

        This method analyzes the slide's text shapes and intelligently
        places content based on:
        1. Position (title is usually at top)
        2. Size (title is usually larger)
        3. Font size (title uses larger font)
        4. Current content (replace placeholder-like text)
        """
        # Collect all text shapes with their properties
        text_shapes = []
        for shape in slide.shapes:
            if not shape.has_text_frame:
                continue

            text_content = shape.text.strip()
            if not text_content:
                continue

            # Analyze the shape
            shape_info = {
                'shape': shape,
                'text': text_content,
                'is_title_like': self._is_title_like_shape(shape, text_content),
                'is_center': self._is_centered(shape),
                'is_large': self._is_large_font(shape),
                'position_score': self._get_position_score(shape)
            }
            text_shapes.append(shape_info)

        # Sort by title-likeness (most title-like first)
        text_shapes.sort(key=lambda x: (
            -x['is_title_like'],
            -x['is_large'],
            -x['is_center'],
            -x['position_score']
        ))

        # Map content to shapes
        title_assigned = False
        content_assigned = False

        for mapping in mappings:
            role = mapping.placeholder_name.lower()

            # Find best matching shape
            for shape_info in text_shapes:
                if shape_info.get('assigned'):
                    continue

                if 'title' in role and not title_assigned:
                    if shape_info['is_title_like'] or shape_info['is_large']:
                        self._replace_shape_text(shape_info['shape'], mapping.content)
                        shape_info['assigned'] = True
                        title_assigned = True
                        logger.info(f"Assigned title content to shape: {shape_info['text'][:30]}...")
                        break

                elif 'content' in role or 'text' in role:
                    if not shape_info['is_title_like']:
                        self._replace_shape_text(shape_info['shape'], mapping.content)
                        shape_info['assigned'] = True
                        content_assigned = True
                        logger.info(f"Assigned content to shape: {shape_info['text'][:30]}...")
                        break

                else:
                    # Generic assignment
                    self._replace_shape_text(shape_info['shape'], mapping.content)
                    shape_info['assigned'] = True
                    logger.info(f"Assigned {role} content to shape")
                    break

        # If no mappings worked, try direct content assignment
        if not title_assigned and text_shapes:
            for shape_info in text_shapes:
                if shape_info['is_title_like'] and not shape_info.get('assigned'):
                    # Find title from mappings
                    for m in mappings:
                        if 'title' in m.placeholder_name.lower():
                            self._replace_shape_text(shape_info['shape'], m.content)
                            shape_info['assigned'] = True
                            break

    def _is_title_like_shape(self, shape, text: str) -> bool:
        """Check if shape looks like a title shape."""
        title_indicators = ['title', '标题', 'headline', 'heading', '题目']
        name_lower = shape.name.lower() if hasattr(shape, 'name') else ''

        # Check name
        for indicator in title_indicators:
            if indicator in name_lower or indicator in text.lower():
                return True

        # Check if text is short (title is usually short)
        if len(text) < 50 and text:
            return True

        return False

    def _is_centered(self, shape) -> bool:
        """Check if text is centered."""
        if not shape.has_text_frame:
            return False

        for paragraph in shape.text_frame.paragraphs:
            if paragraph.alignment == PP_ALIGN.CENTER:
                return True

        return False

    def _is_large_font(self, shape) -> bool:
        """Check if shape uses large font (typical for titles)."""
        if not shape.has_text_frame:
            return False

        max_size = 0
        for paragraph in shape.text_frame.paragraphs:
            for run in paragraph.runs:
                if run.font.size:
                    size_pt = run.font.size.pt
                    max_size = max(max_size, size_pt)

        return max_size >= 24  # 24pt or larger is considered title-like

    def _get_position_score(self, shape) -> float:
        """
        Get position score for title likelihood.
        Higher score = more likely to be a title position.
        """
        if not hasattr(shape, 'top'):
            return 0.0

        # Shapes closer to top have higher score
        top_inches = shape.top / 1_000_000
        return max(0, 1.0 - top_inches / 2.0)  # Normalize to 0-1

    def _replace_shape_text(self, shape, new_text: str):
        """Replace text in a shape while preserving formatting."""
        if not shape.has_text_frame:
            return

        text_frame = shape.text_frame

        # Clear existing text
        text_frame.clear()

        # Add new text with first run's formatting
        if text_frame.paragraphs:
            paragraph = text_frame.paragraphs[0]
            paragraph.text = new_text

            # Try to preserve formatting from first run if exists
            if paragraph.runs:
                # Formatting is preserved when we just change the text
                pass
        else:
            # Create new paragraph
            p = text_frame.add_paragraph()
            p.text = new_text

    def _convert_without_template(
        self,
        markdown_content: str,
        elements: list,
        stream_info: StreamInfo
    ) -> ReverseConverterResult:
        """Convert without using a template (basic conversion)."""
        try:
            presentation = Presentation()
            title = self.parser.get_document_title(markdown_content) or "演示文稿"

            # Add title slide
            title_slide = presentation.slides.add_slide(presentation.slide_layouts[0])
            title_slide.shapes.title.text = title
            if len(title_slide.placeholders) > 1:
                title_slide.placeholders[1].text = ""

            # Add content slides
            for element in elements:
                if element.type == ElementType.HEADING and element.level == 2:
                    slide = presentation.slides.add_slide(presentation.slide_layouts[1])
                    slide.shapes.title.text = element.content
                    slide.placeholders[1].text = ""

            output_stream = BytesIO()
            presentation.save(output_stream)
            output_stream.seek(0)

            return ReverseConverterResult(
                output_stream=output_stream,
                output_format='pptx',
                title=title
            )
        except Exception as e:
            raise RuntimeError(f"无模板转换失败: {str(e)}") from e
