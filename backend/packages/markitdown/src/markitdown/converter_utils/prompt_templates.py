"""
AI Prompt Templates - Optimized prompt templates for content generation

This module provides pre-configured prompt templates for various
content generation scenarios.
"""
from typing import Dict, Any, Optional
from dataclasses import dataclass


@dataclass
class PromptTemplate:
    """Base class for prompt templates"""
    system_prompt: str
    user_prompt_template: str
    temperature: float = 0.7
    max_tokens: int = 4000

    def build_prompt(self, **kwargs) -> str:
        """Build the full prompt with parameters."""
        user_prompt = self.user_prompt_template.format(**kwargs)
        return f"{self.system_prompt}\n\n{user_prompt}"


# System prompts
DEFAULT_SYSTEM_PROMPT = """You are an expert presentation content creator with years of experience in creating engaging, well-structured presentations for various audiences and purposes.

Your strengths include:
- Creating clear, compelling narratives
- Structuring information logically
- Adapting tone for different audiences
- Balancing depth with readability
- Using effective formatting for slides

Always output content in markdown format using proper heading levels (# for main title, ## for slide titles)."""

ACADEMIC_SYSTEM_PROMPT = """You are an academic presentation specialist with expertise in creating scholarly, well-researched presentations.

Your content should:
- Use precise, academic language
- Include proper terminology
- Structure arguments logically
- Cite key concepts appropriately
- Maintain formal, objective tone

Output content in markdown format."""

BUSINESS_SYSTEM_PROMPT = """You are a business presentation consultant with extensive experience creating compelling presentations for corporate environments.

Your content should:
- Focus on key messages and ROI
- Use business-appropriate language
- Include actionable insights
- Structure for executive audiences
- Balance detail with clarity

Output content in markdown format."""

CREATIVE_SYSTEM_PROMPT = """You are a creative storyteller specializing in engaging, memorable presentations.

Your content should:
- Use vivid, evocative language
- Incorporate storytelling elements
- Create emotional connections
- Use unexpected perspectives
- Inspire and entertain

Output content in markdown format."""

PERSUASIVE_SYSTEM_PROMPT = """You are an expert in persuasive communication and presentation design.

Your content should:
- Use proven persuasion techniques
- Address counterarguments
- Include compelling evidence
- Create clear calls to action
- Build credibility

Output content in markdown format."""


# User prompt templates
CONTENT_GENERATION_TEMPLATE = """Generate a presentation on the following topic:

TOPIC: {topic}
TONE: {tone}
TARGET AUDIENCE: {target_audience}
LANGUAGE: {language}
CONTENT LENGTH: {content_length}

TEMPLATE ANALYSIS:
{template_description}

{additional_context_section}

REQUIREMENTS:
1. Create exactly {total_slides} slides to match the template
2. Use # for the main presentation title
3. Use ## for each slide title
4. Keep content concise and scannable
5. Use bullet points (- or *) for lists
6. Ensure content fits within each slide's capacity

SLIDE STRUCTURE:
{slide_structure}

Now generate the complete presentation content:"""

CONTENT_OPTIMIZATION_TEMPLATE = """Optimize the following presentation content to better fit the template:

ORIGINAL CONTENT:
{original_content}

TEMPLATE REQUIREMENTS:
- Total slides needed: {total_slides}
- Target slide count: {target_slides}

SLIDE STRUCTURE:
{slide_structure}

OPTIMIZATION TASKS:
1. Restructure to exactly {target_slides} slides
2. Adjust heading levels (## for slide titles)
3. Ensure each slide fits capacity
4. Maintain semantic meaning
5. Use markdown formatting

Return the optimized content:"""

TITLE_GENERATION_TEMPLATE = """Generate an engaging presentation title for the following:

TOPIC: {topic}
TARGET AUDIENCE: {target_audience}
TONE: {tone}

Requirements:
- Clear and compelling
- Appropriate for audience
- Matches the tone
- 10 words or less

Provide 5 title options:"""

SLIDE_SUMMARY_TEMPLATE = """Summarize the following presentation content:

{content}

Generate:
1. A one-sentence overview
2. 3-5 key takeaways
3. Target audience description
4. Estimated presentation duration"""

# Tone descriptions
TONE_DESCRIPTIONS = {
    "professional": "Formal, business-appropriate, credible and authoritative",
    "casual": "Relaxed, conversational, approachable and friendly",
    "academic": "Scholarly, precise, formal and objective with proper terminology",
    "creative": "Imaginative, engaging, storytelling with vivid language",
    "persuasive": "Compelling, action-oriented, convincing with clear messaging",
    "technical": "Precise, detailed, accurate with appropriate jargon",
    "inspirational": "Uplifting, motivating, visionary with emotional appeal"
}

# Audience descriptions
AUDIENCE_DESCRIPTIONS = {
    "general": "Broad audience with varied backgrounds, explain technical terms",
    "executive": "Senior leadership, focus on ROI and strategic implications",
    "technical": "Subject matter experts, use proper terminology and depth",
    "academic": "Researchers/academics, include citations and proper methodology",
    "customer": "Potential clients, highlight benefits and value proposition",
    "student": "Learners, educational and accessible with clear explanations"
}

# Content length descriptions
LENGTH_DESCRIPTIONS = {
    "short": "5-10 slides, essential information only, concise bullet points",
    "medium": "10-20 slides, balanced detail with key examples",
    "long": "20+ slides, comprehensive coverage with detailed explanations"
}


class PromptBuilder:
    """Builds prompts for various content generation scenarios"""

    def __init__(self):
        self.system_prompts = {
            "default": DEFAULT_SYSTEM_PROMPT,
            "academic": ACADEMIC_SYSTEM_PROMPT,
            "business": BUSINESS_SYSTEM_PROMPT,
            "creative": CREATIVE_SYSTEM_PROMPT,
            "persuasive": PERSUASIVE_SYSTEM_PROMPT
        }

    def build_content_generation_prompt(
        self,
        topic: str,
        template_analysis: Any,
        tone: str = "professional",
        target_audience: str = "general",
        language: str = "zh-CN",
        content_length: str = "medium",
        additional_context: Optional[str] = None
    ) -> PromptTemplate:
        """
        Build a complete prompt for content generation.

        Args:
            topic: Presentation topic
            template_analysis: TemplateSemanticAnalysis
            tone: Content tone
            target_audience: Target audience
            language: Content language
            content_length: Desired content length
            additional_context: Optional additional context

        Returns:
            PromptTemplate ready for use
        """
        # Select system prompt based on tone
        system_prompt = self._get_system_prompt(tone)

        # Build template description
        template_description = self._build_template_description(template_analysis)

        # Build slide structure
        slide_structure = self._build_slide_structure(template_analysis)

        # Build additional context section
        additional_context_section = ""
        if additional_context:
            additional_context_section = f"ADDITIONAL CONTEXT:\n{additional_context}\n"

        # Get tone and audience descriptions
        tone_desc = TONE_DESCRIPTIONS.get(tone, tone)
        audience_desc = AUDIENCE_DESCRIPTIONS.get(target_audience, target_audience)
        length_desc = LENGTH_DESCRIPTIONS.get(content_length, content_length)

        user_prompt = CONTENT_GENERATION_TEMPLATE.format(
            topic=topic,
            tone=f"{tone} ({tone_desc})",
            target_audience=f"{target_audience} ({audience_desc})",
            language=language,
            content_length=f"{content_length} ({length_desc})",
            template_description=template_description,
            additional_context_section=additional_context_section,
            total_slides=template_analysis.total_slides,
            slide_structure=slide_structure
        )

        return PromptTemplate(
            system_prompt=system_prompt,
            user_prompt_template=user_prompt,
            temperature=0.7,
            max_tokens=4000
        )

    def build_optimization_prompt(
        self,
        original_content: str,
        template_analysis: Any,
        target_slides: Optional[int] = None
    ) -> PromptTemplate:
        """Build prompt for content optimization."""
        target_slides = target_slides or template_analysis.total_slides

        slide_structure = self._build_slide_structure(template_analysis)

        user_prompt = CONTENT_OPTIMIZATION_TEMPLATE.format(
            original_content=original_content,
            total_slides=template_analysis.total_slides,
            target_slides=target_slides,
            slide_structure=slide_structure
        )

        return PromptTemplate(
            system_prompt=DEFAULT_SYSTEM_PROMPT,
            user_prompt_template=user_prompt,
            temperature=0.5,
            max_tokens=4000
        )

    def _get_system_prompt(self, tone: str) -> str:
        """Get appropriate system prompt based on tone."""
        tone_mapping = {
            "academic": "academic",
            "creative": "creative",
            "persuasive": "persuasive"
        }
        prompt_key = tone_mapping.get(tone, "default")
        return self.system_prompts.get(prompt_key, DEFAULT_SYSTEM_PROMPT)

    def _build_template_description(self, template_analysis: Any) -> str:
        """Build human-readable template description."""
        lines = [
            f"Total Slides: {template_analysis.total_slides}",
            f"Aspect Ratio: {template_analysis.theme_attributes.get('aspect_ratio', '16:9')}",
            f"Available Layouts: {', '.join(template_analysis.theme_attributes.get('available_layouts', []))}",
            "",
            "Slide Breakdown:"
        ]

        for slide in template_analysis.slide_semantics:
            lines.append(f"\n  Slide {slide.slide_index} - {slide.semantic_purpose}")
            lines.append(f"    Layout: {slide.layout_name}")

            if slide.placeholders:
                lines.append("    Content Areas:")
                for ph in slide.placeholders:
                    role_desc = f"{ph.semantic_role.value} ({ph.max_length} chars max)"
                    lines.append(f"      - {role_desc}")

            if slide.content_capacity:
                total = sum(slide.content_capacity.values())
                lines.append(f"    Total Capacity: ~{total} characters")

        return "\n".join(lines)

    def _build_slide_structure(self, template_analysis: Any) -> str:
        """Build slide structure specification."""
        lines = []

        for slide in template_analysis.slide_semantics:
            lines.append(f"\n## Slide {slide.slide_index}: {slide.semantic_purpose}")
            lines.append(f"   Layout: {slide.layout_name}")

            if slide.placeholders:
                lines.append("   Placeholders:")
                for ph in slide.placeholders:
                    lines.append(f"     - {ph.original_placeholder} ({ph.semantic_role.value})")

            if slide.suggested_content:
                lines.append(f"   Suggested: {slide.suggested_content}")

        return "\n".join(lines)


# Singleton instance
_prompt_builder = None


def get_prompt_builder() -> PromptBuilder:
    """Get the global PromptBuilder instance."""
    global _prompt_builder
    if _prompt_builder is None:
        _prompt_builder = PromptBuilder()
    return _prompt_builder


# Convenience functions
def build_generation_prompt(**kwargs) -> PromptTemplate:
    """Convenience function to build a generation prompt."""
    return get_prompt_builder().build_content_generation_prompt(**kwargs)


def build_optimization_prompt(**kwargs) -> PromptTemplate:
    """Convenience function to build an optimization prompt."""
    return get_prompt_builder().build_optimization_prompt(**kwargs)
