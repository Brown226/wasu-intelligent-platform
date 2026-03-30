"""
AI Content Generator - Generates markdown content using OpenAI-compatible APIs

This module provides AI-powered content generation capabilities using
OpenAI-compatible API endpoints. It supports custom base URLs for
compatibility with various AI providers.
"""
from typing import List, Dict, Any, Optional
from dataclasses import dataclass
from enum import Enum
import httpx
import json
import logging


logger = logging.getLogger(__name__)


class AIProvider(Enum):
    """Supported AI providers"""
    OPENAI = "openai"
    ANTHROPIC = "anthropic"
    AZURE_OPENAI = "azure_openai"
    CUSTOM = "custom"


@dataclass
class AIConfig:
    """AI service configuration"""
    provider: AIProvider
    api_key: str
    base_url: str  # Custom endpoint URL
    model: str
    temperature: float = 0.7
    max_tokens: int = 4000
    timeout: int = 60

    def to_dict(self) -> Dict[str, Any]:
        """Convert to dictionary for JSON serialization"""
        return {
            "provider": self.provider.value,
            "api_key": "***",  # Don't expose API key
            "base_url": self.base_url,
            "model": self.model,
            "temperature": self.temperature,
            "max_tokens": self.max_tokens,
            "timeout": self.timeout
        }


@dataclass
class ContentGenerationRequest:
    """Request for content generation"""
    topic: str
    template_analysis: Any  # TemplateSemanticAnalysis
    additional_context: Optional[str] = None
    tone: str = "professional"
    target_audience: str = "general"
    language: str = "zh-CN"
    content_length: str = "medium"  # short, medium, long


@dataclass
class GeneratedContent:
    """Generated content structure"""
    markdown: str
    slides_content: List[Dict[str, Any]]
    metadata: Dict[str, Any]
    confidence_score: float


class AIContentGenerator:
    """
    Generates presentation content using AI.

    This class uses OpenAI-compatible API endpoints to generate
    contextually appropriate content based on template analysis.
    """

    def __init__(self, config: AIConfig):
        """
        Initialize the AI content generator.

        Args:
            config: AIConfig containing API settings
        """
        self.config = config
        self.client = httpx.AsyncClient(timeout=config.timeout)

    async def generate_content(self, request: ContentGenerationRequest) -> GeneratedContent:
        """
        Generate content based on template and topic.

        Args:
            request: ContentGenerationRequest with generation parameters

        Returns:
            GeneratedContent: Generated markdown and metadata
        """
        try:
            # Build AI prompt based on template analysis
            prompt = self._build_generation_prompt(request)

            # Call AI API
            response_text = await self._call_ai_api(prompt)

            # Parse response into structured content
            content = self._parse_ai_response(response_text, request.template_analysis)

            logger.info(f"Successfully generated content for topic: {request.topic}")
            return content

        except Exception as e:
            logger.error(f"Content generation failed: {str(e)}")
            raise

    def _build_generation_prompt(self, request: ContentGenerationRequest) -> str:
        """
        Build optimized prompt for AI content generation.

        Args:
            request: ContentGenerationRequest

        Returns:
            str: Formatted prompt for AI
        """
        template = request.template_analysis
        topic = request.topic
        tone = request.tone
        target_audience = request.target_audience
        language = request.language
        content_length = request.content_length
        additional_context = request.additional_context or ""
        total_slides = template.total_slides
        
        # Build template description
        template_desc = self._build_template_description(template)

        # Use a safer approach with string concatenation
        prompt = """
You are an expert presentation content creator. Your task is to generate presentation content that **exactly matches** the provided template structure.

CORE REQUIREMENTS
- **CRITICAL**: Generate content that perfectly fits the template's slide count and structure
- **CRITICAL**: Each slide's content must match its semantic purpose
- **CRITICAL**: Follow the template's content capacity guidelines for each slide

INPUT INFORMATION
TOPIC: %s
Tone: %s
Target Audience: %s
Language: %s
Content Length: %s

TEMPLATE STRUCTURE (MANDATORY TO FOLLOW)
%s

""" % (topic, tone, target_audience, language, content_length, template_desc)

        if additional_context:
            prompt += "ADDITIONAL CONTEXT\n%s\n\n" % additional_context

        prompt += """
DETAILED GUIDELINES
1. **EXACT SLIDE COUNT**: Generate exactly %d slides. No more, no less.
2. **SLIDE PURPOSE ALIGNMENT**: Each slide's content must match its semantic purpose:
   - Title slide: Main presentation title and subtitle
   - Agenda slide: Clear table of contents with all presentation sections
   - Content slides: Detailed information matching the slide's layout and capacity
   - Summary slide: Key takeaways and conclusions
   - Closing slide: Thank you message and contact information
3. **CONTENT CAPACITY**: Respect the maximum character limits for each content area
4. **HEADING HIERARCHY**:
   - Use `#` for the main presentation title (only once at the beginning)
   - Use `##` for slide titles (one per slide)
   - Use `###` for section headings within slides (if needed)
5. **FORMATTING**:
   - Use bullet points (- or *) for lists
   - Keep paragraphs concise
   - Use appropriate formatting for the content type
6. **LOGICAL FLOW**: Ensure smooth transition between slides and sections
7. **TEMPLATE ALIGNMENT**: Reference the template's available layouts and content areas in your content

OUTPUT FORMAT (STRICTLY FOLLOW)
```markdown
# Main Presentation Title

## Slide 1 Title
Content for slide 1...

## Slide 2 Title
- Key point 1
- Key point 2
- Key point 3

[Continue for all %d slides]
```

VERIFICATION CHECKLIST (YOUR OUTPUT MUST PASS THESE)
- [ ] Exact %d slides generated
- [ ] Each slide matches its semantic purpose
- [ ] Content fits within capacity limits
- [ ] Correct heading hierarchy used
- [ ] Logical flow between slides
- [ ] All template requirements addressed

Now generate the presentation content that perfectly matches the template structure:
""" % (total_slides, total_slides, total_slides)

    def _build_template_description(self, template_analysis: Any) -> str:
        """Build a human-readable template description."""
        total_slides = template_analysis.total_slides
        available_layouts = ', '.join(template_analysis.theme_attributes.get('available_layouts', []))
        
        lines = [
            "- Total slides: %d" % total_slides,
            "- Available layouts: %s" % available_layouts,
            "",
            "Slide structure:"
        ]

        for slide in template_analysis.slide_semantics:
            slide_index = slide.slide_index
            semantic_purpose = slide.semantic_purpose
            layout_name = slide.layout_name
            
            lines.append("  Slide %d (%s):" % (slide_index, semantic_purpose))
            lines.append("    Layout: %s" % layout_name)

            if slide.placeholders:
                lines.append("    Content areas:")
                for ph in slide.placeholders:
                    semantic_role = ph.semantic_role.value
                    max_length = ph.max_length
                    lines.append("      - %s (max %d chars)" % (semantic_role, max_length))

            if slide.content_capacity:
                total_capacity = sum(slide.content_capacity.values())
                lines.append("    Total capacity: ~%d chars" % total_capacity)

            lines.append("")

        return "\n".join(lines)

    async def _call_ai_api(self, prompt: str) -> str:
        """
        Call OpenAI-compatible API.

        Args:
            prompt: Prompt to send to AI

        Returns:
            str: AI response text

        Raises:
            httpx.HTTPError: If API call fails
        """
        headers = {
            "Authorization": f"Bearer {self.config.api_key}",
            "Content-Type": "application/json"
        }

        payload = {
            "model": self.config.model,
            "messages": [
                {
                    "role": "system",
                    "content": "You are a professional presentation content creator. You generate well-structured, engaging content for presentations."
                },
                {
                    "role": "user",
                    "content": prompt
                }
            ],
            "temperature": self.config.temperature,
            "max_tokens": self.config.max_tokens
        }

        # Ensure base_url doesn't end with /v1 if already in the path
        base_url = self.config.base_url.rstrip('/')
        endpoint = f"{base_url}/chat/completions"

        logger.info(f"Calling AI API at: {endpoint}")

        try:
            response = await self.client.post(
                endpoint,
                headers=headers,
                json=payload
            )
            response.raise_for_status()

            data = response.json()
            content = data["choices"][0]["message"]["content"]
            return content

        except httpx.HTTPStatusError as e:
            logger.error(f"API call failed with status {e.response.status_code}: {e.response.text}")
            raise
        except (json.JSONDecodeError, KeyError) as e:
            logger.error(f"Failed to parse API response: {str(e)}")
            raise

    def _parse_ai_response(self, response: str, template_analysis: Any) -> GeneratedContent:
        """
        Parse AI response into structured content.

        Args:
            response: Raw AI response text
            template_analysis: Template analysis for structure reference

        Returns:
            GeneratedContent: Parsed content
        """
        # Extract markdown (sometimes AI wraps it in code blocks)
        markdown = self._extract_markdown(response)

        # Parse into slides
        slides_content = self._parse_slides(markdown, template_analysis)

        # Calculate confidence score (simple heuristic)
        confidence = self._calculate_confidence(markdown, template_analysis)

        return GeneratedContent(
            markdown=markdown,
            slides_content=slides_content,
            metadata={
                "total_chars": len(markdown),
                "slide_count": len(slides_content),
                "template_match": self._assess_template_match(slides_content, template_analysis)
            },
            confidence_score=confidence
        )

    def _extract_markdown(self, response: str) -> str:
        """Extract markdown from AI response, handling code blocks."""
        response = response.strip()

        # Check if wrapped in markdown code block
        if response.startswith("```"):
            # Find the first and last ```
            lines = response.split('\n')
            if len(lines) >= 3:
                # Skip first line (```markdown) and last line (```)
                return '\n'.join(lines[1:-1])

        return response

    def _parse_slides(self, markdown: str, template_analysis: Any) -> List[Dict[str, Any]]:
        """Parse markdown into slide-level content."""
        slides = []
        lines = markdown.split('\n')

        current_slide = {"title": "", "content": []}
        slide_count = 0

        for line in lines:
            if line.startswith('## '):
                # New slide
                if current_slide["title"] or current_slide["content"]:
                    slides.append(current_slide)
                    slide_count += 1
                current_slide = {"title": line[3:], "content": []}
            elif line.startswith('# '):
                # Main title - add as first slide
                if slide_count == 0:
                    current_slide["title"] = line[2:]
                    current_slide["is_title"] = True
            elif line.strip():
                current_slide["content"].append(line)

        # Add last slide
        if current_slide["title"] or current_slide["content"]:
            slides.append(current_slide)

        return slides

    def _calculate_confidence(self, markdown: str, template_analysis: Any) -> float:
        """Calculate confidence score based on template match."""
        score = 0.5  # Base score

        # Check slide count match
        slide_count = len(markdown.split('## '))
        if abs(slide_count - template_analysis.total_slides) <= 1:
            score += 0.3

        # Check for proper markdown structure
        if markdown.strip() and '#' in markdown:
            score += 0.1

        # Check content length
        if len(markdown) > 200:
            score += 0.1

        return min(score, 1.0)

    def _assess_template_match(self, slides_content: List[Dict], template_analysis: Any) -> Dict[str, Any]:
        """Assess how well generated content matches template."""
        return {
            "slide_count_match": len(slides_content) == template_analysis.total_slides,
            "generated_slides": len(slides_content),
            "expected_slides": template_analysis.total_slides,
            "structure_aligned": abs(len(slides_content) - template_analysis.total_slides) <= 1
        }

    async def optimize_content_for_template(
        self,
        content: str,
        template_analysis: Any
    ) -> str:
        """
        Optimize content to better fit template structure.

        Args:
            content: Original markdown content
            template_analysis: Template analysis

        Returns:
            str: Optimized markdown content
        """
        prompt = self._build_optimization_prompt(content, template_analysis)

        try:
            response_text = await self._call_ai_api(prompt)
            return self._extract_markdown(response_text)
        except Exception as e:
            logger.error(f"Content optimization failed: {str(e)}")
            # Return original content on failure
            return content

    def _build_optimization_prompt(self, content: str, template_analysis: Any) -> str:
        """Build prompt for content optimization."""
        template_desc = self._build_template_description(template_analysis)
        total_slides = template_analysis.total_slides
        
        # Use a simpler approach with format method instead of f-strings for better compatibility
        prompt = """
You are an expert presentation editor. Your task is to rewrite and restructure the provided content to perfectly match the specified template structure.

CORE OBJECTIVE
Transform the original content to exactly fit the template's slide count, structure, and semantic requirements while preserving the core message.

INPUT MATERIAL

ORIGINAL CONTENT
{content}

TEMPLATE STRUCTURE (MANDATORY TO FOLLOW)
{template_desc}

OPTIMIZATION TASKS (ALL MUST BE COMPLETED)
1. EXACT SLIDE COUNT: Restructure to exactly {total_slides} slides
2. SEMANTIC ALIGNMENT: Each slide's content must match its semantic purpose
3. CONTENT DISTRIBUTION: Distribute content according to each slide's capacity limits
4. HEADING HIERARCHY:
   - Use # for main presentation title (only once)
   - Use ## for slide titles (one per slide)
   - Use ### for section headings within slides (if needed)
5. TEMPLATE COMPLIANCE: Follow the template's layout and content area guidelines
6. MESSAGE PRESERVATION: Maintain all key information and core message from original content
7. FLOW IMPROVEMENT: Ensure smooth logical flow between slides

OUTPUT FORMAT (STRICTLY FOLLOW)
# Optimized Presentation Title

## Slide 1 Title
Optimized content for slide 1...

## Slide 2 Title
- Key point 1
- Key point 2
- Key point 3

[Continue for all {total_slides} slides]

VERIFICATION CHECKLIST (YOUR OUTPUT MUST PASS THESE)
- [ ] Exact {total_slides} slides
- [ ] Each slide matches its semantic purpose
- [ ] Content fits within capacity limits
- [ ] Correct heading hierarchy
- [ ] All original key points preserved
- [ ] Smooth logical flow
- [ ] Perfect template alignment

Now generate the optimized content that perfectly matches the template structure:
"""
        
        return prompt.format(content=content, template_desc=template_desc, total_slides=total_slides)

    async def close(self):
        """Close the HTTP client."""
        await self.client.aclose()

    async def __aenter__(self):
        """Async context manager entry."""
        return self

    async def __aexit__(self, exc_type, exc_val, exc_tb):
        """Async context manager exit."""
        await self.close()
