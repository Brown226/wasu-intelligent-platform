import fs from 'fs'
import path from 'path'
import os from 'os'
import { v4 as uuidv4 } from 'uuid'
import { fileURLToPath } from 'url'
import PythonProcessManager from '../utils/pythonBridge.js'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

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

export class MarkItDownService {
  private pythonManager: PythonProcessManager
  private scriptPath: string
  private tempDir: string
  private readonly defaultTimeout: number = 60000 // 60 秒
  private static instance: MarkItDownService | null = null
  private initialized = false

  constructor() {
    this.pythonManager = new PythonProcessManager()
    
    // 确定 Python 脚本路径
    const scriptName = 'markitdown_wrapper.py'
    const possiblePaths = [
      path.join(process.cwd(), 'scripts', scriptName),
      path.join(__dirname, '..', '..', 'scripts', scriptName),
      path.join(__dirname, 'scripts', scriptName),
    ]
    
    this.scriptPath = possiblePaths.find(p => fs.existsSync(p)) || possiblePaths[0]
    
    // 临时文件目录
    this.tempDir = path.join(os.tmpdir(), 'markitdown-conversions')
    if (!fs.existsSync(this.tempDir)) {
      fs.mkdirSync(this.tempDir, { recursive: true })
    }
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
   * 初始化服务（预启动 Python 进程）
   */
  async initialize(): Promise<void> {
    if (this.initialized) {
      return
    }

    try {
      console.log('[MarkItDownService] 正在初始化...')
      
      // 验证 Python 环境 - 使用帮助命令测试脚本可用性
      const testResult = await this.pythonManager.executePythonScript({
        scriptPath: this.scriptPath,
        args: ['--help'],
        timeout: 10000
      })

      // 帮助命令会返回 exit code 0，即使输出到 stderr
      if (testResult.success || testResult.stdout?.includes('MarkItDown')) {
        console.log('[MarkItDownService] 初始化成功')
        this.initialized = true
      } else {
        console.error('[MarkItDownService] 初始化失败:', testResult.error)
        throw new Error(`MarkItDown 初始化失败: ${testResult.error}`)
      }
    } catch (error) {
      console.error('[MarkItDownService] 初始化错误:', error)
      throw error
    }
  }

  /**
   * 检查服务是否已初始化
   */
  isInitialized(): boolean {
    return this.initialized
  }

  /**
   * 转换文件为 Markdown
   */
  async convertFile(
    filePath: string,
    originalName: string,
    options?: ConversionOptions
  ): Promise<MarkItDownResult> {
    const startTime = Date.now()
    const fileExt = path.extname(originalName).slice(1).toLowerCase()
    
    try {
      // 验证文件是否存在
      if (!fs.existsSync(filePath)) {
        throw new Error(`文件不存在：${filePath}`)
      }

      // 准备参数
      const args: string[] = [
        filePath,
        '--extension', fileExt,
      ]

      // 添加可选参数
      if (options?.usePlugins) {
        args.push('--use-plugins')
      }

      if (options?.keepDataUris) {
        args.push('--keep-data-uris')
      }

      // 执行 Python 脚本
      const timeout = options?.timeout || this.defaultTimeout
      const result = await this.pythonManager.executePythonScript({
        scriptPath: this.scriptPath,
        args,
        timeout,
      })

      const conversionTime = Date.now() - startTime

      if (!result.success) {
        throw new Error(result.error || 'MarkItDown 转换失败')
      }

      // 解析结果
      const data = result.data as any
      if (!data?.success) {
        throw new Error(data?.error || 'MarkItDown 转换失败')
      }

      return {
        success: true,
        filename: originalName,
        markdown: data.markdown || '',
        title: data.title || path.basename(originalName, path.extname(originalName)),
        metadata: data.metadata || {},
        file_size: data.file_size,
        conversion_time: conversionTime,
      }
    } catch (error: any) {
      console.error('MarkItDown 转换错误:', error)
      return {
        success: false,
        filename: originalName,
        markdown: '',
        title: undefined,
        metadata: {},
        conversion_time: Date.now() - startTime,
      }
    }
  }

  /**
   * 从流转换文件为 Markdown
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
      // 写入临时文件
      fs.writeFileSync(tempFilePath, fileBuffer)

      // 调用文件转换方法
      const result = await this.convertFile(tempFilePath, originalName, options)

      // 更新转换时间（包含文件写入时间）
      result.conversion_time = Date.now() - startTime

      return result
    } finally {
      // 清理临时文件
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
   * 反向转换：Markdown 转其他格式
   * 支持：docx, xlsx, pptx, pdf, html
   */
  async reverseConvert(
    markdownContent: string,
    outputFormat: string
  ): Promise<{ buffer: Buffer; filename: string }> {
    const tempInputPath = path.join(this.tempDir, `temp_${uuidv4()}.md`)
    const tempOutputPath = path.join(this.tempDir, `temp_${uuidv4()}.${outputFormat}`)
    
    try {
      // 写入临时 Markdown 文件
      fs.writeFileSync(tempInputPath, markdownContent, 'utf-8')

      // 调用 Python 脚本进行反向转换
      const scriptPath = path.join(__dirname, '..', '..', 'scripts', 'reverse_convert.py')
      
      const result = await this.pythonManager.executePythonScript({
        scriptPath,
        args: [
          tempInputPath,
          '--output', tempOutputPath,
          '--format', outputFormat
        ],
        timeout: 120000
      })

      if (!result.success || result.data?.error) {
        throw new Error(result.data?.error || '反向转换失败')
      }

      // 读取生成的文件
      if (!fs.existsSync(tempOutputPath)) {
        throw new Error('转换后的文件未生成')
      }

      const buffer = fs.readFileSync(tempOutputPath)
      const filename = `converted_${Date.now()}.${outputFormat}`

      return { buffer, filename }
    } finally {
      // 清理临时文件
      if (fs.existsSync(tempInputPath)) {
        try {
          fs.unlinkSync(tempInputPath)
        } catch (error) {
          console.error('清理临时输入文件失败:', error)
        }
      }
      if (fs.existsSync(tempOutputPath)) {
        try {
          fs.unlinkSync(tempOutputPath)
        } catch (error) {
          console.error('清理临时输出文件失败:', error)
        }
      }
    }
  }

  /**
   * 测试连接（本地模式始终返回 true）
   */
  async testConnection(): Promise<boolean> {
    try {
      // 检查 Python 脚本是否存在
      if (!fs.existsSync(this.scriptPath)) {
        console.error('MarkItDown Python 脚本不存在:', this.scriptPath)
        return false
      }

      // 简单测试 Python 环境
      const result = await this.pythonManager.executePythonScript({
        scriptPath: this.scriptPath,
        args: ['--help'],
        timeout: 5000,
      })

      return result.success || !result.error?.includes('No such file')
    } catch (error) {
      console.error('MarkItDown 连接测试失败:', error)
      return false
    }
  }

  /**
   * 获取支持的格式列表（精简版：只支持 6 种必要格式）
   */
  getSupportedFormats(): string[] {
    return [
      // Word 文档
      'docx', 'doc',
      // Excel 表格
      'xlsx', 'xls',
      // PowerPoint 演示文稿
      'pptx', 'ppt',
      // PDF 文档
      'pdf',
      // Markdown 文件
      'md',
      // 文本文件
      'txt',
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
      await this.pythonManager.destroy()
      
      // 清理临时目录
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
