"""
Smart Content Mapper - Intelligently maps generated content to template placeholders

This module provides intelligent content mapping capabilities that use
semantic analysis to match generated content with appropriate template
placeholders.
"""
from typing import List, Dict, Any, Optional
from dataclasses import dataclass
import re
import logging


logger = logging.getLogger(__name__)


@dataclass
class ContentMapping:
    """Mapping of content to placeholder"""
    placeholder_name: str
    slide_index: int
    content: str
    confidence: float
    alternatives: List[str]

    def to_dict(self) -> Dict[str, Any]:
        """Convert to dictionary for JSON serialization"""
        return {
            "placeholder_name": self.placeholder_name,
            "slide_index": self.slide_index,
            "content": self.content,
            "confidence": self.confidence,
            "alternatives": self.alternatives
        }


@dataclass
class SlideContentPlan:
    """Content plan for a single slide"""
    slide_index: int
    layout_name: str
    mappings: List[ContentMapping]
    overflow_handling: str
    optimization_notes: List[str]

    def to_dict(self) -> Dict[str, Any]:
        """Convert to dictionary for JSON serialization"""
        return {
            "slide_index": self.slide_index,
            "layout_name": self.layout_name,
            "mappings": [m.to_dict() for m in self.mappings],
            "overflow_handling": self.overflow_handling,
            "optimization_notes": self.optimization_notes
        }


class SmartContentMapper:
    """
    Intelligently maps generated content to template placeholders.

    This class uses semantic analysis and various heuristics to determine
    the best mapping between generated content and template placeholders.
    """

    # Role keywords for content matching
    ROLE_KEYWORDS = {
        "title": ["title", "headline", "heading", "主标题", "标题", "题目"],
        "subtitle": ["subtitle", "subheading", "副标题"],
        "heading": ["heading", "section", "章节"],
        "content": ["content", "text", "body", "内容", "正文"],
        "list": ["list", "bullet", "item", "point", "列表"],
        "summary": ["summary", "conclusion", "总结", "结论"],
        "agenda": ["agenda", "contents", "toc", "目录"],
    }

    def __init__(self, template_analysis: Any):
        """
        Initialize the content mapper.

        Args:
            template_analysis: TemplateSemanticAnalysis from TemplateSemanticAnalyzer
        """
        self.template_analysis = template_analysis
        self.slide_semantics = template_analysis.slide_semantics

    def map_content_to_template(
        self,
        generated_content: Any  # GeneratedContent
    ) -> List[SlideContentPlan]:
        """
        Map generated content slides to template slides.

        Args:
            generated_content: GeneratedContent from AIContentGenerator

        Returns:
            List of SlideContentPlan, one for each template slide
        """
        plans = []
        slides_content = generated_content.slides_content

        for slide_semantic in self.slide_semantics:
            plan = self._map_slide_content(slide_semantic, slides_content, plans)
            if plan:
                plans.append(plan)

        # Handle any remaining content
        if len(slides_content) > len(plans):
            self._distribute_remaining_content(slides_content, plans)

        # Validate and optimize plans
        self._optimize_plans(plans)

        return plans

    def _map_slide_content(
        self,
        slide_semantic: Any,
        generated_slides: List[Dict],
        existing_plans: List[SlideContentPlan]
    ) -> Optional[SlideContentPlan]:
        """
        Map content for a single slide.

        Args:
            slide_semantic: SlideSemanticInfo
            generated_slides: List of generated slide dictionaries
            existing_plans: Already created plans

        Returns:
            SlideContentPlan or None if no matching content found
        """
        # Find best matching generated content
        used_indices = {p.slide_index for p in existing_plans}
        matching_content = self._find_best_matching_content(
            slide_semantic,
            generated_slides,
            used_indices
        )

        if not matching_content:
            return self._create_empty_plan(slide_semantic)

        # Create mappings for placeholders
        mappings = self._create_placeholder_mappings(
            slide_semantic,
            matching_content
        )

        # Determine overflow strategy
        overflow_handling = self._determine_overflow_strategy(slide_semantic, matching_content)

        # Generate optimization notes
        notes = self._generate_optimization_notes(slide_semantic, matching_content)

        return SlideContentPlan(
            slide_index=slide_semantic.slide_index,
            layout_name=slide_semantic.layout_name,
            mappings=mappings,
            overflow_handling=overflow_handling,
            optimization_notes=notes
        )

    def _find_best_matching_content(
        self,
        slide_semantic: Any,
        generated_slides: List[Dict],
        used_indices: set
    ) -> Optional[Dict]:
        """
        Find best matching generated content for a slide.

        Args:
            slide_semantic: SlideSemanticInfo
            generated_slides: List of generated slide dictionaries
            used_indices: Set of already used slide indices

        Returns:
            Best matching slide dict or None
        """
        candidates = [
            (i, slide)
            for i, slide in enumerate(generated_slides)
            if i not in used_indices
        ]

        if not candidates:
            return None

        # Score each candidate
        scored = [
            (i, slide, self._calculate_semantic_score(slide_semantic, slide))
            for i, slide in candidates
        ]

        # Sort by score descending
        scored.sort(key=lambda x: x[2], reverse=True)

        return scored[0][1] if scored else None

    def _calculate_semantic_score(
        self,
        slide_semantic: Any,
        generated_slide: Dict
    ) -> float:
        """
        Calculate semantic similarity score between slide and content.

        Args:
            slide_semantic: SlideSemanticInfo
            generated_slide: Generated slide dictionary

        Returns:
            float: Similarity score (0-1)
        """
        score = 0.0

        # Check title/content match
        slide_title = generated_slide.get("title", "").lower()
        slide_content = " ".join(generated_slide.get("content", []))

        # Check against slide purpose
        purpose = slide_semantic.semantic_purpose.lower()

        if purpose == "title":
            if len(slide_content) < 200:  # Title slides should be short
                score += 0.5
        elif purpose == "agenda":
            if any(kw in slide_title + slide_content for kw in self.ROLE_KEYWORDS["agenda"]):
                score += 0.5
        elif purpose == "summary":
            if any(kw in slide_title + slide_content for kw in self.ROLE_KEYWORDS["summary"]):
                score += 0.5
        elif "content" in purpose:
            # Content slides should have substantial text
            if len(slide_content) > 100:
                score += 0.3

        # Check placeholder count match
        placeholder_count = len(slide_semantic.placeholders)
        content_lines = len(generated_slide.get("content", []))

        if placeholder_count > 0 and content_lines >= placeholder_count:
            score += 0.2

        # Check content capacity
        total_capacity = sum(slide_semantic.content_capacity.values())
        content_length = len(slide_title) + len(slide_content)

        if content_length <= total_capacity * 1.2:  # Allow 20% overage
            score += 0.2
        elif content_length > total_capacity * 1.5:
            score -= 0.2

        return min(score, 1.0)

    def _create_placeholder_mappings(
        self,
        slide_semantic: Any,
        generated_slide: Dict
    ) -> List[ContentMapping]:
        """
        Create mappings for all placeholders in a slide.

        Args:
            slide_semantic: SlideSemanticInfo
            generated_slide: Generated slide dictionary

        Returns:
            List of ContentMapping
        """
        mappings = []
        slide_title = generated_slide.get("title", "")
        slide_content = generated_slide.get("content", [])
        full_content = slide_title + "\n" + "\n".join(slide_content)

        for placeholder in slide_semantic.placeholders:
            role = placeholder.semantic_role.value

            # Determine best content for this placeholder
            if role == "title":
                content = slide_title
                confidence = 0.9 if slide_title else 0.5
            elif role == "subtitle":
                # First line of content if available
                content = slide_content[0] if slide_content else ""
                confidence = 0.7
            elif role in ["content", "text", "body"]:
                content = "\n".join(slide_content)
                confidence = 0.8
            elif role == "list":
                # Format as list
                content = self._format_as_list(slide_content)
                confidence = 0.7
            else:
                # Use full content as fallback
                content = full_content
                confidence = 0.5

            # Truncate if needed
            if placeholder.max_length and len(content) > placeholder.max_length:
                content = content[:placeholder.max_length - 3] + "..."

            # Generate alternatives
            alternatives = self._generate_alternatives(content, role)

            mappings.append(ContentMapping(
                placeholder_name=placeholder.original_placeholder,
                slide_index=slide_semantic.slide_index,
                content=content,
                confidence=confidence,
                alternatives=alternatives
            ))

        return mappings

    def _format_as_list(self, content_lines: List[str]) -> str:
        """Format content as a bulleted list."""
        if not content_lines:
            return ""

        # Check if already a list
        if any(line.strip().startswith(("-", "*", "•", "1.", "2.")) for line in content_lines):
            return "\n".join(content_lines)

        # Format as list
        return "\n".join(f"• {line}" for line in content_lines if line.strip())

    def _generate_alternatives(self, content: str, role: str) -> List[str]:
        """Generate alternative content versions."""
        alternatives = []

        # Shorter version
        if len(content) > 100:
            words = content.split()
            if len(words) > 20:
                alternatives.append(" ".join(words[:len(words) // 2]) + "...")

        # One-line version
        if "\n" in content:
            alternatives.append(content.split("\n")[0])

        return alternatives[:2]  # Max 2 alternatives

    def _determine_overflow_strategy(
        self,
        slide_semantic: Any,
        generated_slide: Dict
    ) -> str:
        """
        Determine how to handle content overflow.

        Args:
            slide_semantic: SlideSemanticInfo
            generated_slide: Generated slide dictionary

        Returns:
            str: Overflow strategy (truncate, split, compress)
        """
        total_capacity = sum(slide_semantic.content_capacity.values())
        content_length = (
            len(generated_slide.get("title", "")) +
            sum(len(c) for c in generated_slide.get("content", []))
        )

        if content_length <= total_capacity:
            return "none"
        elif content_length <= total_capacity * 1.2:
            return "compress"
        elif content_length <= total_capacity * 1.5:
            return "truncate"
        else:
            return "split"

    def _generate_optimization_notes(
        self,
        slide_semantic: Any,
        generated_slide: Dict
    ) -> List[str]:
        """Generate optimization notes for the slide."""
        notes = []

        # Check capacity
        total_capacity = sum(slide_semantic.content_capacity.values())
        content_length = len(generated_slide.get("title", "")) + sum(
            len(c) for c in generated_slide.get("content", [])
        )

        if content_length > total_capacity:
            notes.append(f"Content exceeds capacity by {content_length - total_capacity} chars")

        # Check placeholder count
        if len(slide_semantic.placeholders) == 0:
            notes.append("No placeholders found - may need manual template adjustment")

        # Check layout type
        if slide_semantic.semantic_purpose == "title":
            if len(generated_slide.get("content", [])) > 2:
                notes.append("Title slide has too much content")

        return notes

    def _create_empty_plan(self, slide_semantic: Any) -> SlideContentPlan:
        """Create an empty plan for slides with no matching content."""
        return SlideContentPlan(
            slide_index=slide_semantic.slide_index,
            layout_name=slide_semantic.layout_name,
            mappings=[],
            overflow_handling="none",
            optimization_notes=["No matching content generated"]
        )

    def _distribute_remaining_content(
        self,
        generated_slides: List[Dict],
        plans: List[SlideContentPlan]
    ):
        """Distribute any remaining content to suitable slides."""
        # Find content slides that can accept more content
        content_plans = [p for p in plans if p.overflow_handling == "none"]

        for slide in generated_slides[len(plans):]:
            if content_plans:
                # Add to the first content plan
                plan = content_plans[0]
                plan.optimization_notes.append(f"Additional content added: {slide.get('title', '')}")

    def _optimize_plans(self, plans: List[SlideContentPlan]):
        """Optimize content plans for better template fit."""
        for plan in plans:
            # Sort mappings by confidence
            plan.mappings.sort(key=lambda m: m.confidence, reverse=True)

            # Merge low-confidence mappings
            if len(plan.mappings) > 3:
                # Keep top 3, merge others
                top_mappings = plan.mappings[:3]
                other_mappings = plan.mappings[3:]

                if other_mappings:
                    merged_content = "\n".join(m.content for m in other_mappings)
                    # Add to the highest confidence mapping
                    top_mappings[0].content += "\n" + merged_content
                    top_mappings[0].alternatives = []

                plan.mappings = top_mappings

    def create_replacement_dict(self, plans: List[SlideContentPlan]) -> Dict[str, str]:
        """
        Create a replacement dictionary for PlaceholderReplacer.

        Args:
            plans: List of SlideContentPlan

        Returns:
            Dict mapping placeholder names to content
        """
        replacements = {}

        for plan in plans:
            for mapping in plan.mappings:
                # Use original placeholder name
                placeholder = mapping.placeholder_name

                # Add content (use highest confidence mapping for each placeholder)
                if placeholder not in replacements or mapping.confidence > 0.7:
                    replacements[placeholder] = mapping.content

        return replacements

    def calculate_fit_score(self, content: str, placeholder: Any) -> float:
        """
        Calculate how well content fits in a placeholder.

        Args:
            content: Content text
            placeholder: SemanticPlaceholder

        Returns:
            float: Fit score (0-1)
        """
        score = 1.0

        # Length check
        if placeholder.max_length:
            if len(content) > placeholder.max_length:
                score -= 0.5 * (len(content) / placeholder.max_length - 1)

        # Role check
        role = placeholder.semantic_role.value
        if role == "title" and len(content.split()) > 10:
            score -= 0.2
        elif role == "list" and not any(c in content for c in ["-", "*", "•"]):
            score -= 0.3

        return max(score, 0.0)
