import fs from 'fs'
import FormData from 'form-data'
import fetch from 'node-fetch'
import path from 'path'
import os from 'os'

export interface MarkItDownResult {
  success: boolean
  filename: string
  markdown: string
  title?: string
}

export class MarkItDownService {
  private apiUrl: string

  constructor(apiUrl: string) {
    this.apiUrl = apiUrl
  }

  async convertFile(filePath: string, originalName: string): Promise<MarkItDownResult> {
    try {
      const formData = new FormData()
      formData.append('file', fs.createReadStream(filePath), {
        filename: originalName
      })

      const response = await fetch(`${this.apiUrl}/convert`, {
        method: 'POST',
        body: formData
      })

      if (!response.ok) {
        const errorText = await response.text()
        throw new Error(`MarkItDown API error ${response.status}: ${errorText}`)
      }

      const result = await response.json() as MarkItDownResult

      if (!result.success) {
        throw new Error('MarkItDown conversion failed')
      }

      return result
    } catch (error) {
      console.error('MarkItDown conversion error:', error)
      throw error
    }
  }

  async reverseConvert(markdownContent: string, outputFormat: string): Promise<{ buffer: Buffer; filename: string }> {
    let tempFilePath: string | null = null
    
    try {
      const tempDir = path.join(os.tmpdir(), 'markitdown-reverse')
      if (!fs.existsSync(tempDir)) {
        fs.mkdirSync(tempDir, { recursive: true })
      }
      
      tempFilePath = path.join(tempDir, `temp_${Date.now()}.md`)
      fs.writeFileSync(tempFilePath, markdownContent, 'utf-8')

      const formData = new FormData()
      formData.append('file', fs.createReadStream(tempFilePath), {
        filename: 'content.md'
      })
      formData.append('output_format', outputFormat)

      const response = await fetch(`${this.apiUrl}/reverse-convert`, {
        method: 'POST',
        body: formData
      })

      if (!response.ok) {
        const errorText = await response.text()
        throw new Error(`MarkItDown reverse convert API error ${response.status}: ${errorText}`)
      }

      const buffer = await response.buffer()
      
      let filename = `converted_${Date.now()}.${outputFormat}`
      const contentDisposition = response.headers.get('content-disposition')
      if (contentDisposition) {
        const filenameMatch = contentDisposition.match(/filename="?([^";]+)"?/)
        if (filenameMatch && filenameMatch[1]) {
          filename = filenameMatch[1]
        }
      }

      return { buffer, filename }
    } catch (error) {
      console.error('MarkItDown reverse convert error:', error)
      throw error
    } finally {
      if (tempFilePath && fs.existsSync(tempFilePath)) {
        fs.unlinkSync(tempFilePath)
      }
    }
  }

  async testConnection(): Promise<boolean> {
    try {
      const controller = new AbortController()
      const timeoutId = setTimeout(() => controller.abort(), 5000)
      
      const response = await fetch(this.apiUrl, {
        method: 'GET',
        signal: controller.signal
      })
      
      clearTimeout(timeoutId)
      return response.ok
    } catch (error) {
      console.error('MarkItDown connection test failed:', error)
      return false
    }
  }
}
