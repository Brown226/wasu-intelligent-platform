import fs from 'fs'
import path from 'path'
import os from 'os'
import { v4 as uuidv4 } from 'uuid'
import axios from 'axios'
import { config } from '../config/config.js'

export interface MarkItDownResult {
  success: boolean
  filename: string
  markdown: string
  title?: string
  metadata?: Record<string, any>
  file_size?: number
  conversion_time?: number
  error?: string
}

export interface ConversionOptions {
  extension?: string
  mimeType?: string
  usePlugins?: boolean
  keepDataUris?: boolean
  timeout?: number
}

interface HealthResponse {
  status?: string
  version?: string
  error?: string
  [key: string]: any
}

interface ConvertResponse {
  success?: boolean
  markdown?: string
  content?: string
  title?: string
  metadata?: Record<string, any>
  file_size?: number
  error?: string
  [key: string]: any
}

export class MarkItDownService {
  private apiUrl: string
  private apiKey: string
  private timeout: number
  private tempDir: string
  private static instance: MarkItDownService | null = null

  constructor() {
    this.apiUrl = config.markitdown.apiUrl
    this.apiKey = config.markitdown.apiKey
    this.timeout = config.markitdown.timeout

    this.tempDir = path.join(os.tmpdir(), 'markitdown-conversions')
    if (!fs.existsSync(this.tempDir)) {
      fs.mkdirSync(this.tempDir, { recursive: true })
    }

    console.log(`[MarkItDownService] 初始化完成，API URL: ${this.apiUrl}`)
  }

  /**
   * 获取单例实例
   */
  static getInstance(): MarkItDownService {
    if (!MarkItDownService.instance) {
      MarkItDownService.instance = new MarkItDownService()
    }
    return MarkItDownService.instance
  }

  /**
   * 获取 HTTP 请求头
   */
  private getHeaders(): Record<string, string> {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    }
    if (this.apiKey) {
      headers['Authorization'] = `Bearer ${this.apiKey}`
    }
    return headers
  }

  /**
   * 转换文件为 Markdown（通过 HTTP 调用 Docker 服务）
   */
  async convertFile(
    filePath: string,
    originalName: string,
    options?: ConversionOptions
  ): Promise<MarkItDownResult> {
    const startTime = Date.now()

    try {
      if (!fs.existsSync(filePath)) {
        throw new Error(`文件不存在：${filePath}`)
      }

      const fileBuffer = fs.readFileSync(filePath)
      return await this.convertStream(fileBuffer, originalName, options)
    } catch (error: any) {
      console.error('MarkItDown 转换错误:', error)
      return {
        success: false,
        filename: originalName,
        markdown: '',
        title: undefined,
        metadata: {},
        conversion_time: Date.now() - startTime,
        error: error.message || '转换失败',
      }
    }
  }

  /**
   * 从流转换文件为 Markdown（通过 HTTP 调用 Docker 服务）
   */
  async convertStream(
    fileBuffer: Buffer,
    originalName: string,
    options?: ConversionOptions
  ): Promise<MarkItDownResult> {
    const startTime = Date.now()
    const fileExt = path.extname(originalName).slice(1).toLowerCase()
    const tempFilePath = path.join(this.tempDir, `temp_${uuidv4()}.${fileExt}`)

    try {
      fs.writeFileSync(tempFilePath, fileBuffer)

      const formData = new FormData()
      const blob = new Blob([fileBuffer])
      formData.append('file', blob, originalName)

      const headers: Record<string, string> = {}
      if (this.apiKey) {
        headers['Authorization'] = `Bearer ${this.apiKey}`
      }

      const response = await axios.post<ConvertResponse>(
        `${this.apiUrl}/convert`,
        formData,
        {
          headers,
          timeout: options?.timeout || this.timeout,
        }
      )

      const data = response.data
      if (data.error) {
        throw new Error(data.error)
      }

      return {
        success: true,
        filename: originalName,
        markdown: data.markdown || data.content || '',
        title: data.title || path.basename(originalName, path.extname(originalName)),
        metadata: data.metadata || {},
        file_size: data.file_size || fileBuffer.length,
        conversion_time: Date.now() - startTime,
      }
    } catch (error: any) {
      console.error('MarkItDown 转换错误:', error)
      let errorMessage = '转换失败'
      if (error?.isAxiosError || error?.config) {
        errorMessage = error.response?.data?.error || error.message
      } else if (error instanceof Error) {
        errorMessage = error.message
      }

      return {
        success: false,
        filename: originalName,
        markdown: '',
        title: undefined,
        metadata: {},
        conversion_time: Date.now() - startTime,
        error: errorMessage,
      }
    } finally {
      if (fs.existsSync(tempFilePath)) {
        try {
          fs.unlinkSync(tempFilePath)
        } catch (error) {
          console.error('清理临时文件失败:', error)
        }
      }
    }
  }

  /**
   * 反向转换：Markdown 转其他格式（通过 HTTP 调用 Docker 服务）
   * 支持：docx, xlsx, pptx, pdf, html
   */
  async reverseConvert(
    markdownContent: string,
    outputFormat: string
  ): Promise<{ buffer: Buffer; filename: string }> {
    const tempInputPath = path.join(this.tempDir, `temp_${uuidv4()}.md`)

    try {
      fs.writeFileSync(tempInputPath, markdownContent, 'utf-8')
      const fileBuffer = fs.readFileSync(tempInputPath)

      const formData = new FormData()
      const blob = new Blob([fileBuffer], { type: 'text/markdown' })
      formData.append('file', blob, 'input.md')
      formData.append('output_format', outputFormat)

      const headers: Record<string, string> = {}
      if (this.apiKey) {
        headers['Authorization'] = `Bearer ${this.apiKey}`
      }

      const response = await axios.post(
        `${this.apiUrl}/reverse-convert`,
        formData,
        {
          headers,
          timeout: 120000,
          responseType: 'arraybuffer',
        }
      )

      const buffer = Buffer.from(response.data as ArrayBuffer)
      const filename = `converted_${Date.now()}.${outputFormat}`

      return { buffer, filename }
    } catch (error: any) {
      console.error('MarkItDown 反向转换错误:', error)
      let errorMessage = '反向转换失败'
      if (error?.isAxiosError || error?.config) {
        const responseData = error.response?.data
        if (Buffer.isBuffer(responseData)) {
          const text = responseData.toString('utf-8')
          try {
            const parsed = JSON.parse(text)
            errorMessage = parsed?.error || parsed?.message || text || error.message
          } catch {
            errorMessage = text || error.message
          }
        } else if (typeof responseData === 'string') {
          errorMessage = responseData || error.message
        } else {
          errorMessage = responseData?.error || responseData?.message || error.message
        }
      } else if (error instanceof Error) {
        errorMessage = error.message
      }
      throw new Error(errorMessage)
    } finally {
      if (fs.existsSync(tempInputPath)) {
        try {
          fs.unlinkSync(tempInputPath)
        } catch (error) {
          console.error('清理临时输入文件失败:', error)
        }
      }
    }
  }

  /**
   * 测试连接（通过 HTTP 调用 Docker 服务健康检查）
   */
  async testConnection(): Promise<boolean> {
    try {
      console.log(`[MarkItDownService] 测试连接: ${this.apiUrl}/health`)

      const response = await axios.get<HealthResponse>(`${this.apiUrl}/health`, {
        timeout: 5000,
        headers: this.getHeaders(),
      })

      const isHealthy = response.status === 200
      console.log(`[MarkItDownService] 健康检查结果: ${isHealthy}`, response.data)

      return isHealthy
    } catch (error: any) {
      console.error('[MarkItDownService] 连接测试失败:', error.message)
      return false
    }
  }

  /**
   * 获取服务状态信息
   */
  async getServiceStatus(): Promise<{
    available: boolean
    apiUrl: string
    version?: string
    error?: string
  }> {
    try {
      const response = await axios.get<HealthResponse>(`${this.apiUrl}/health`, {
        timeout: 5000,
      })

      return {
        available: response.status === 200,
        apiUrl: this.apiUrl,
        version: response.data?.version || response.data?.status,
      }
    } catch (error: any) {
      return {
        available: false,
        apiUrl: this.apiUrl,
        error: error.message,
      }
    }
  }

  /**
   * 获取支持的格式列表
   */
  getSupportedFormats(): string[] {
    return [
      'docx', 'doc',
      'xlsx', 'xls',
      'pptx', 'ppt',
      'pdf',
      'md',
      'txt',
      'csv', 'json', 'xml', 'html',
      'epub', 'msg',
      'png', 'jpg', 'jpeg', 'gif', 'svg', 'webp',
      'mp3', 'wav', 'm4a',
    ]
  }

  /**
   * 检查格式是否支持
   */
  isFormatSupported(filename: string): boolean {
    const ext = path.extname(filename).slice(1).toLowerCase()
    return this.getSupportedFormats().includes(ext)
  }

  /**
   * 销毁服务（清理资源）
   */
  async destroy(): Promise<void> {
    try {
      if (fs.existsSync(this.tempDir)) {
        const files = fs.readdirSync(this.tempDir)
        for (const file of files) {
          try {
            fs.unlinkSync(path.join(this.tempDir, file))
          } catch (error) {
            console.error('清理临时文件失败:', error)
          }
        }
      }
    } catch (error) {
      console.error('MarkItDownService 销毁失败:', error)
    }
  }
}

export default MarkItDownService
