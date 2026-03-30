export interface ThinkingExtractionResult {
  thinking: string | null
  content: string
}

const THINKING_PATTERN = /<think>([\s\S]*?)<\/think>/gi
const THINKING_BLOCK_PATTERN = /^\[THINK\]\s*([\s\S]*?)\s*\[\/THINK\]$/i

export class ThinkingExtractor {
  private lastThinking: string | null = null

  extract(fullText: string): ThinkingExtractionResult {
    let thinking: string | null = null
    let content = fullText

    const match = THINKING_PATTERN.exec(fullText)
    if (match && match[1]) {
      thinking = match[1].trim()
      content = fullText.replace(THINKING_PATTERN, '').trim()
    } else {
      const blockMatch = THINKING_BLOCK_PATTERN.exec(fullText)
      if (blockMatch && blockMatch[1]) {
        thinking = blockMatch[1].trim()
        content = fullText.replace(THINKING_BLOCK_PATTERN, '').trim()
      }
    }

    if (thinking && thinking !== this.lastThinking) {
      this.lastThinking = thinking
    }

    return {
      thinking,
      content
    }
  }

  reset() {
    this.lastThinking = null
  }

  static hasThinkingContent(text: string): boolean {
    return THINKING_PATTERN.test(text) || THINKING_BLOCK_PATTERN.test(text)
  }
}
