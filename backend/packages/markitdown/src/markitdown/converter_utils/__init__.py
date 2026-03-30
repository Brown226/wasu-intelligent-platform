from .markdown_parser import MarkdownParser, MarkdownElement, ElementType
from .md2doc_plus import HeaderNumbering, WordStyleManager, MarkdownTableParser, ParagraphFormatter
from .moffee import Page, FrontMatterParser, LayoutParser, SlideCompositor
from .template_parser import TemplateParser, TemplateInfo, SlideLayoutInfo, PlaceholderInfo
from .placeholder_replacer import PlaceholderReplacer
from .layout_mapper import LayoutMapper, ContentMapping, SlideMapping
from .content_paginator import ContentPaginator, ContentPage, OverflowInfo
from .template_analyzer import (
    TemplateSemanticAnalyzer,
    TemplateSemanticAnalysis,
    SlideSemanticInfo,
    SemanticPlaceholder,
    SemanticRole,
    ContentType
)
from .ai_content_generator import (
    AIContentGenerator,
    AIConfig,
    AIProvider,
    ContentGenerationRequest,
    GeneratedContent
)
from .smart_content_mapper import (
    SmartContentMapper,
    ContentMapping as SmartContentMapping,
    SlideContentPlan
)
from .prompt_templates import (
    PromptBuilder,
    PromptTemplate,
    get_prompt_builder,
    build_generation_prompt,
    build_optimization_prompt
)

__all__ = [
    'MarkdownParser',
    'MarkdownElement',
    'ElementType',
    'HeaderNumbering',
    'WordStyleManager',
    'MarkdownTableParser',
    'ParagraphFormatter',
    'Page',
    'FrontMatterParser',
    'LayoutParser',
    'SlideCompositor',
    'TemplateParser',
    'TemplateInfo',
    'SlideLayoutInfo',
    'PlaceholderInfo',
    'PlaceholderReplacer',
    'LayoutMapper',
    'ContentMapping',
    'SlideMapping',
    'ContentPaginator',
    'ContentPage',
    'OverflowInfo',
    # New AI-powered modules
    'TemplateSemanticAnalyzer',
    'TemplateSemanticAnalysis',
    'SlideSemanticInfo',
    'SemanticPlaceholder',
    'SemanticRole',
    'ContentType',
    'AIContentGenerator',
    'AIConfig',
    'AIProvider',
    'ContentGenerationRequest',
    'GeneratedContent',
    'SmartContentMapper',
    'SmartContentMapping',
    'SlideContentPlan',
    'PromptBuilder',
    'PromptTemplate',
    'get_prompt_builder',
    'build_generation_prompt',
    'build_optimization_prompt',
]
