import { spawn, ChildProcess } from 'child_process'
import fs from 'fs'
import path from 'path'
import os from 'os'

/**
 * Python 进程池配置
 */
interface PythonPoolConfig {
  maxConcurrent: number
  timeout: number
  pythonPath: string
  venvPath?: string
}

/**
 * Python 进程包装器
 */
interface PythonProcess {
  id: number
  process: ChildProcess | null
  busy: boolean
  lastUsed: number
  scriptPath?: string
}

/**
 * Python 脚本执行参数
 */
interface PythonScriptOptions {
  scriptPath: string
  args?: string[]
  inputFile?: string
  inputJson?: any
  timeout?: number
}

/**
 * Python 脚本执行结果
 */
interface PythonScriptResult {
  success: boolean
  data?: any
  error?: string
  stdout?: string
  stderr?: string
  exitCode?: number
}

/**
 * Python 子进程管理器
 * 负责管理 Python 进程池，执行 Python 脚本
 */
export class PythonProcessManager {
  private pool: PythonProcess[] = []
  private config: PythonPoolConfig
  private waitingQueue: Array<{
    options: PythonScriptOptions
    resolve: (result: PythonScriptResult) => void
    reject: (error: Error) => void
  }> = []
  private runningCount = 0
  private isDestroyed = false

  constructor(config?: Partial<PythonPoolConfig>) {
    this.config = {
      maxConcurrent: parseInt(process.env.MARKITDOWN_MAX_CONCURRENT || '5'),
      timeout: parseInt(process.env.MARKITDOWN_TIMEOUT || '60') * 1000,
      pythonPath: process.env.MARKITDOWN_PYTHON_PATH || 'python',
      venvPath: process.env.MARKITDOWN_VENV_PATH,
      ...config
    }

    console.log('[PythonBridge] 初始化进程管理器', {
      maxConcurrent: this.config.maxConcurrent,
      timeout: this.config.timeout,
      pythonPath: this.config.pythonPath
    })
  }

  /**
   * 获取或创建空闲进程
   */
  private getIdleProcess(): PythonProcess | null {
    const idle = this.pool.find(p => !p.busy && p.process)
    if (idle) {
      return idle
    }

    if (this.pool.length < this.config.maxConcurrent) {
      return this.createProcess()
    }

    return null
  }

  /**
   * 创建新的 Python 进程
   */
  private createProcess(): PythonProcess {
    const id = Date.now() + Math.random()
    const process: PythonProcess = {
      id,
      process: null,
      busy: false,
      lastUsed: Date.now()
    }

    this.pool.push(process)
    console.log(`[PythonBridge] 创建进程 ${id}, 当前池大小：${this.pool.length}`)

    return process
  }

  /**
   * 初始化 Python 进程
   */
  private initializeProcess(proc: PythonProcess): void {
    if (this.isDestroyed) {
      return
    }

    const pythonPath = this.config.venvPath
      ? path.join(this.config.venvPath, 'Scripts', 'python.exe')
      : this.config.pythonPath

    const child = spawn(pythonPath, ['-u'], {
      stdio: ['pipe', 'pipe', 'pipe'],
      detached: false
    })

    proc.process = child
    proc.lastUsed = Date.now()

    child.on('error', (error) => {
      console.error(`[PythonBridge] 进程 ${proc.id} 错误:`, error.message)
      this.cleanupProcess(proc)
    })

    child.on('exit', (code, signal) => {
      console.log(`[PythonBridge] 进程 ${proc.id} 退出，code: ${code}, signal: ${signal}`)
      proc.process = null
      proc.busy = false
      if (code !== 0 && code !== null) {
        this.cleanupProcess(proc)
      }
    })

    child.stdout.on('data', (data) => {
      console.log(`[PythonBridge] 进程 ${proc.id} 输出:`, data.toString('utf8').trim())
    })

    child.stderr.on('data', (data) => {
      console.warn(`[PythonBridge] 进程 ${proc.id} 错误输出:`, data.toString('utf8').trim())
    })

    console.log(`[PythonBridge] 进程 ${proc.id} 初始化完成`)
  }

  /**
   * 清理进程
   */
  private cleanupProcess(proc: PythonProcess): void {
    if (proc.process) {
      try {
        if (!proc.process.killed) {
          proc.process.kill('SIGTERM')
        }
      } catch (error) {
        console.error(`[PythonBridge] 清理进程 ${proc.id} 失败:`, error)
      }
      proc.process = null
    }
    proc.busy = false
  }

  /**
   * 销毁进程
   */
  private destroyProcess(proc: PythonProcess): void {
    this.cleanupProcess(proc)
    const index = this.pool.indexOf(proc)
    if (index > -1) {
      this.pool.splice(index, 1)
      console.log(`[PythonBridge] 销毁进程 ${proc.id}, 剩余池大小：${this.pool.length}`)
    }
  }

  /**
   * 执行 Python 脚本
   */
  async executePythonScript(options: PythonScriptOptions): Promise<PythonScriptResult> {
    if (this.isDestroyed) {
      return {
        success: false,
        error: '进程管理器已销毁'
      }
    }

    const timeout = options.timeout || this.config.timeout

    return new Promise<PythonScriptResult>((resolve, reject) => {
      const execute = async () => {
        const proc = this.getIdleProcess()

        if (!proc) {
          this.waitingQueue.push({ options, resolve, reject })
          console.log(`[PythonBridge] 无空闲进程，加入等待队列，队列长度：${this.waitingQueue.length}`)
          return
        }

        try {
          await this.runScript(proc, options, timeout, resolve, reject)
        } catch (error) {
          this.releaseProcess(proc)
          reject(error)
        }
      }

      execute()
    })
  }

  /**
   * 运行 Python 脚本
   */
  private async runScript(
    proc: PythonProcess,
    options: PythonScriptOptions,
    timeout: number,
    resolve: (result: PythonScriptResult) => void,
    reject: (error: Error) => void
  ): Promise<void> {
    if (!proc.process) {
      this.initializeProcess(proc)
    }

    if (!proc.process || !proc.process.stdin || !proc.process.stdout) {
      reject(new Error('进程未正确初始化'))
      return
    }

    proc.busy = true
    proc.lastUsed = Date.now()
    proc.scriptPath = options.scriptPath

    const child = proc.process
    let stdout = ''
    let stderr = ''
    let completed = false
    let timeoutId: NodeJS.Timeout | null = null

    const cleanup = () => {
      if (timeoutId) {
        clearTimeout(timeoutId)
        timeoutId = null
      }
      completed = true
    }

    const timeoutHandler = () => {
      if (completed) return

      console.error(`[PythonBridge] 进程 ${proc.id} 执行超时 (${timeout}ms)`)
      cleanup()
      this.cleanupProcess(proc)
      resolve({
        success: false,
        error: `脚本执行超时 (${timeout}ms)`,
        stdout,
        stderr,
        exitCode: -1
      })
    }

    const dataHandler = (data: Buffer) => {
      if (completed) return

      stdout += data.toString('utf8')
      
      try {
        const lines = stdout.trim().split('\n')
        const lastLine = lines[lines.length - 1]
        
        if (lastLine.startsWith('{') && lastLine.endsWith('}')) {
          const result = JSON.parse(lastLine)
          cleanup()
          this.releaseProcess(proc)
          resolve({
            success: true,
            data: result,
            stdout,
            stderr
          })
        }
      } catch (error) {
        // 继续等待更多输出
      }
    }

    const errorHandler = (error: Error) => {
      if (completed) return

      console.error(`[PythonBridge] 进程 ${proc.id} 执行错误:`, error.message)
      cleanup()
      this.releaseProcess(proc)
      resolve({
        success: false,
        error: error.message,
        stdout,
        stderr
      })
    }

    const exitHandler = (code: number | null, signal: NodeJS.Signals | null) => {
      if (completed) return

      console.log(`[PythonBridge] 进程 ${proc.id} 执行完成，exit code: ${code}`)
      cleanup()
      this.releaseProcess(proc)

      if (code === 0) {
        try {
          const parsed = JSON.parse(stdout.trim())
          resolve({
            success: true,
            data: parsed,
            stdout,
            stderr,
            exitCode: code || undefined
          })
        } catch (error) {
          resolve({
            success: true,
            data: stdout.trim(),
            stdout,
            stderr,
            exitCode: code || undefined
          })
        }
      } else {
        resolve({
          success: false,
          error: `脚本执行失败 (exit code: ${code}, signal: ${signal})`,
          stdout,
          stderr,
          exitCode: code || undefined
        })
      }
    }

    child.stdout?.on('data', dataHandler)
    child.stderr?.on('data', (data) => {
      stderr += data.toString()
    })
    child.once('error', errorHandler)
    child.once('exit', exitHandler)

    timeoutId = setTimeout(timeoutHandler, timeout)

    try {
      // 构建脚本参数：跳过脚本路径，只传递实际参数
      const scriptArgs = options.args || []
      
      if (options.inputFile) {
        scriptArgs.push(options.inputFile)
      }

      // 使用 base64 编码传递路径（完全避免 Unicode 和转义问题）
      // Node.js 全局 Buffer
      const scriptPathBase64 = globalThis.Buffer.from(options.scriptPath, 'utf8').toString('base64')
      const argsBase64 = scriptArgs.map(arg => globalThis.Buffer.from(arg, 'utf8').toString('base64'))

      const pythonCode = `
import sys
import base64

# 使用 base64 解码安全设置 sys.argv（完全避免 Unicode 转义问题）
sys.argv = [
    base64.b64decode('${scriptPathBase64}').decode('utf-8'),
    ${argsBase64.map(b64 => `base64.b64decode('${b64}').decode('utf-8')`).join(', ')}
]

try:
    script_path = sys.argv[0]
    with open(script_path, 'r', encoding='utf-8') as f:
        code = f.read()
    
    exec_globals = {'__name__': '__main__', '__file__': script_path}
    exec(code, exec_globals)
except Exception as e:
    import traceback
    print(json.dumps({'error': str(e), 'traceback': traceback.format_exc()}), flush=True)
    sys.exit(1)
`.trim()

      child.stdin?.write(pythonCode + '\n')
      child.stdin?.write('__PYTHON_SCRIPT_END__\n')
      
      if (options.inputJson) {
        child.stdin?.write(JSON.stringify(options.inputJson) + '\n')
      }
      
      child.stdin?.end()
    } catch (error) {
      cleanup()
      this.releaseProcess(proc)
      reject(error as Error)
    }
  }

  /**
   * 释放进程回池
   */
  private releaseProcess(proc: PythonProcess): void {
    proc.busy = false
    proc.lastUsed = Date.now()
    proc.scriptPath = undefined

    console.log(`[PythonBridge] 释放进程 ${proc.id}, 等待队列长度：${this.waitingQueue.length}`)

    if (this.waitingQueue.length > 0 && proc.process) {
      const next = this.waitingQueue.shift()
      if (next) {
        this.runScript(proc, next.options, this.config.timeout, next.resolve, next.reject)
      }
    }
  }

  /**
   * 获取池状态
   */
  getPoolStatus(): {
    total: number
    busy: number
    idle: number
    waiting: number
  } {
    const busy = this.pool.filter(p => p.busy).length
    return {
      total: this.pool.length,
      busy,
      idle: this.pool.length - busy,
      waiting: this.waitingQueue.length
    }
  }

  /**
   * 销毁管理器
   */
  async destroy(): Promise<void> {
    console.log('[PythonBridge] 销毁进程管理器')
    this.isDestroyed = true

    for (const proc of this.pool) {
      this.destroyProcess(proc)
    }

    for (const item of this.waitingQueue) {
      item.reject(new Error('进程管理器已销毁'))
    }

    this.waitingQueue = []
    this.pool = []
  }
}

/**
 * 从文件读取输入并执行 Python 脚本
 */
export async function executePythonScriptFromFile(
  scriptPath: string,
  inputFilePath: string,
  options?: Omit<PythonScriptOptions, 'scriptPath' | 'inputFile'>
): Promise<PythonScriptResult> {
  const manager = new PythonProcessManager()
  
  try {
    const result = await manager.executePythonScript({
      scriptPath,
      inputFile: inputFilePath,
      ...options
    })
    return result
  } finally {
    await manager.destroy()
  }
}

/**
 * 直接执行 Python 脚本并返回 JSON 结果
 */
export async function executePythonScriptWithJson(
  scriptPath: string,
  inputJson: any,
  options?: Omit<PythonScriptOptions, 'scriptPath' | 'inputJson'>
): Promise<PythonScriptResult> {
  const manager = new PythonProcessManager()
  
  try {
    const result = await manager.executePythonScript({
      scriptPath,
      inputJson,
      ...options
    })
    return result
  } finally {
    await manager.destroy()
  }
}

export default PythonProcessManager
