export interface SSEEvent {
  field: string
  value: string
  raw: string
}

export class SSEParser {
  private buffer = ''

  parse(chunk: string): SSEEvent[] {
    this.buffer += chunk
    const events: SSEEvent[] = []

    const lines = this.buffer.split('\n')
    this.buffer = lines.pop() || ''

    let currentEvent: Partial<SSEEvent> = {}

    for (const line of lines) {
      if (line.trim() === '') {
        if (currentEvent.field || currentEvent.value) {
          events.push({
            field: currentEvent.field || '',
            value: currentEvent.value || '',
            raw: currentEvent.raw || ''
          })
          currentEvent = {}
        }
        continue
      }

      const colonIndex = line.indexOf(':')
      if (colonIndex === -1) continue

      const field = line.slice(0, colonIndex).trim()
      let value = line.slice(colonIndex + 1).trim()

      if (value.startsWith(' ')) {
        value = value.slice(1)
      }

      if (field === 'data') {
        currentEvent = { field: 'data', value, raw: line }
      }
    }

    return events
  }

  static parseLine(line: string): { field: string; value: string } {
    const colonIndex = line.indexOf(':')
    if (colonIndex === -1) {
      return { field: '', value: '' }
    }
    const field = line.slice(0, colonIndex).trim()
    let value = line.slice(colonIndex + 1).trim()
    if (value.startsWith(' ')) {
      value = value.slice(1)
    }
    return { field, value }
  }

  static parseData(value: string): any {
    try {
      return JSON.parse(value)
    } catch {
      return value
    }
  }

  static isDone(value: string): boolean {
    return value === '[DONE]' || value.trim() === '[DONE]'
  }
}

export function isGoMemoryAddress(text: string): boolean {
  return /^\[0x[0-9a-fA-F]+( 0x[0-9a-fA-F]+)*\]$/.test(text.trim())
}
