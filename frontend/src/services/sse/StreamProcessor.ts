import { SSEParser, isGoMemoryAddress } from './SSEParser'
import { ThinkingExtractor } from './ThinkingExtractor'

export interface StreamMessage {
  text: string
  thinking: string | null
  conversationId: string
  messageId: string
  done: boolean
}

export interface StreamProcessorOptions {
  platform?: 'ragflow' | 'maxkb' | 'sqlbot' | 'dify'
}

export class StreamProcessor {
  private parser: SSEParser
  private thinkingExtractor: ThinkingExtractor
  private conversationId = ''
  private messageId = ''
  private fullText = ''

  constructor(_options: StreamProcessorOptions = {}) {
    this.parser = new SSEParser()
    this.thinkingExtractor = new ThinkingExtractor()
  }

  processChunk(chunk: string): StreamMessage | null {
    const events = this.parser.parse(chunk)

    for (const event of events) {
      if (event.field !== 'data') continue

      const dataStr = event.value
      if (SSEParser.isDone(dataStr)) continue
      if (isGoMemoryAddress(dataStr)) continue

      let data: any
      try {
        data = JSON.parse(dataStr)
      } catch {
        continue
      }

      if (data.error) {
        throw new Error(data.details || data.error || 'Stream error')
      }

      let text = this.extractText(data)
      if (text && !isGoMemoryAddress(text)) {
        this.fullText += text
        const { thinking, content } = this.thinkingExtractor.extract(this.fullText)
        this.updateIds(data)
        return {
          text: content,
          thinking,
          conversationId: this.conversationId,
          messageId: this.messageId,
          done: false
        }
      }

      this.updateIds(data)
    }

    return null
  }

  createDoneMessage(): StreamMessage {
    const { thinking, content } = this.thinkingExtractor.extract(this.fullText)
    return {
      text: content,
      thinking,
      conversationId: this.conversationId,
      messageId: this.messageId,
      done: true
    }
  }

  private extractText(data: any): string {
    if (typeof data === 'string') {
      return data
    }

    if (typeof data.content === 'string') {
      return data.content
    }
    if (data.event === 'message' || data.event === 'text_chunk') {
      return data.answer || data.text || ''
    }
    if (data.choices?.[0]?.delta?.content) {
      return data.choices[0].delta.content
    }

    const fields = ['text', 'answer', 'delta', 'message', 'result']
    for (const field of fields) {
      const value = data[field]
      if (typeof value === 'string' && value.trim()) {
        return value
      }
    }

    return ''
  }

  private updateIds(data: any) {
    if (data.chat_id) {
      this.conversationId = data.chat_id
    } else if (data.conversation_id) {
      this.conversationId = data.conversation_id
    }

    if (data.chat_record_id) {
      this.messageId = data.chat_record_id
    } else if (data.message_id) {
      this.messageId = data.message_id
    }
  }

  reset() {
    this.conversationId = ''
    this.messageId = ''
    this.fullText = ''
    this.thinkingExtractor.reset()
  }
}
