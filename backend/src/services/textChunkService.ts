export interface TextChunk {
  index: number
  content: string
  is_first: boolean
  is_last: boolean
}

export class TextChunkService {
  private readonly MAX_CHUNK_SIZE = 8000
  private readonly OVERLAP_SIZE = 500
  private readonly MIN_CHUNK_SIZE = 1000

  chunkText(text: string): TextChunk[] {
    if (!text || text.length === 0) {
      return []
    }

    if (text.length <= this.MAX_CHUNK_SIZE) {
      return [{
        index: 0,
        content: text,
        is_first: true,
        is_last: true
      }]
    }

    const chunks: TextChunk[] = []
    let startIndex = 0
    let chunkIndex = 0

    while (startIndex < text.length) {
      let endIndex = startIndex + this.MAX_CHUNK_SIZE

      if (endIndex >= text.length) {
        chunks.push({
          index: chunkIndex,
          content: text.substring(startIndex),
          is_first: chunkIndex === 0,
          is_last: true
        })
        break
      }

      endIndex = this.findBestSplitPoint(text, startIndex, endIndex)

      const chunkContent = text.substring(startIndex, endIndex)
      chunks.push({
        index: chunkIndex,
        content: chunkContent,
        is_first: chunkIndex === 0,
        is_last: false
      })

      startIndex = endIndex - this.OVERLAP_SIZE
      if (startIndex < 0) {
        startIndex = 0
      }

      chunkIndex++
    }

    if (chunks.length > 0) {
      chunks[chunks.length - 1].is_last = true
    }

    return chunks
  }

  private findBestSplitPoint(text: string, start: number, end: number): number {
    const segment = text.substring(start, end)
    
    const doubleNewlinePos = segment.lastIndexOf('\n\n')
    const singleNewlinePos = segment.lastIndexOf('\n')
    const periodPos = segment.lastIndexOf('。')
    const commaPos = segment.lastIndexOf('，')
    const semicolonPos = segment.lastIndexOf('；')

    const candidates = [
      { pos: doubleNewlinePos, priority: 5 },
      { pos: singleNewlinePos, priority: 4 },
      { pos: periodPos, priority: 3 },
      { pos: semicolonPos, priority: 2 },
      { pos: commaPos, priority: 1 }
    ]

    const minAcceptablePosition = start + this.MIN_CHUNK_SIZE

    for (const candidate of candidates) {
      if (candidate.pos > minAcceptablePosition) {
        return start + candidate.pos + (candidate.priority >= 4 ? 1 : 0)
      }
    }

    return end
  }

  formatChunkForAI(chunk: TextChunk, totalChunks: number, userQuestion: string): string {
    let prefix = ''
    
    if (chunk.is_first && chunk.is_last) {
      prefix = '文档内容：\n\n'
    } else if (chunk.is_first) {
      prefix = `文档内容（第1部分，共${totalChunks}部分）：\n\n`
    } else if (chunk.is_last) {
      prefix = `文档内容（第${totalChunks}部分，共${totalChunks}部分）：\n\n`
    } else {
      prefix = `文档内容（第${chunk.index + 1}部分，共${totalChunks}部分）：\n\n`
    }

    return `${prefix}${chunk.content}\n\n用户问题：${userQuestion}`
  }

  estimateTokenCount(text: string): number {
    const chineseChars = (text.match(/[\u4e00-\u9fa5]/g) || []).length
    const englishWords = text.replace(/[\u4e00-\u9fa5]/g, ' ').split(/\s+/).filter(w => w.length > 0).length
    
    return chineseChars * 1.5 + englishWords
  }

  getOptimalChunkSize(targetTokens: number = 4000): number {
    return Math.floor(targetTokens / 1.5)
  }
}

export const textChunkService = new TextChunkService()
