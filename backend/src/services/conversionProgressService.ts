import { EventEmitter } from 'events'

export interface ConversionTask {
  id: string
  userId: string
  fileName: string
  status: 'pending' | 'processing' | 'completed' | 'failed' | 'cancelled'
  progress: number // 0-100
  stage?: string // 当前阶段：解析、转换、生成等
  result?: any
  error?: string
  createdAt: number
  updatedAt: number
  estimatedTimeRemaining?: number // 预计剩余时间（毫秒）
}

export class ConversionProgressService extends EventEmitter {
  private tasks: Map<string, ConversionTask> = new Map()
  private readonly maxTasksPerUser = 10 // 每个用户最多 10 个并发任务

  constructor() {
    super()
  }

  /**
   * 创建新的转换任务
   */
  createTask(userId: string, fileName: string): string {
    const taskId = this.generateTaskId()
    
    const task: ConversionTask = {
      id: taskId,
      userId,
      fileName,
      status: 'pending',
      progress: 0,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    }

    this.tasks.set(taskId, task)
    this.emit('task:created', task)
    
    return taskId
  }

  /**
   * 更新任务进度
   */
  updateProgress(
    taskId: string,
    progress: number,
    stage?: string,
    estimatedTimeRemaining?: number
  ): boolean {
    const task = this.tasks.get(taskId)
    if (!task) {
      return false
    }

    task.progress = Math.min(100, Math.max(0, progress))
    if (stage) {
      task.stage = stage
    }
    if (estimatedTimeRemaining !== undefined) {
      task.estimatedTimeRemaining = estimatedTimeRemaining
    }
    task.updatedAt = Date.now()

    if (task.status === 'pending') {
      task.status = 'processing'
    }

    this.tasks.set(taskId, task)
    this.emit('task:progress', task)

    return true
  }

  /**
   * 标记任务完成
   */
  completeTask(taskId: string, result?: any): boolean {
    const task = this.tasks.get(taskId)
    if (!task) {
      return false
    }

    task.status = 'completed'
    task.progress = 100
    task.result = result
    task.updatedAt = Date.now()

    this.tasks.set(taskId, task)
    this.emit('task:completed', task)

    return true
  }

  /**
   * 标记任务失败
   */
  failTask(taskId: string, error: string): boolean {
    const task = this.tasks.get(taskId)
    if (!task) {
      return false
    }

    task.status = 'failed'
    task.error = error
    task.updatedAt = Date.now()

    this.tasks.set(taskId, task)
    this.emit('task:failed', task)

    return true
  }

  /**
   * 取消任务
   */
  cancelTask(taskId: string): boolean {
    const task = this.tasks.get(taskId)
    if (!task) {
      return false
    }

    task.status = 'cancelled'
    task.updatedAt = Date.now()

    this.tasks.set(taskId, task)
    this.emit('task:cancelled', task)

    return true
  }

  /**
   * 获取任务状态
   */
  getTask(taskId: string): ConversionTask | undefined {
    return this.tasks.get(taskId)
  }

  /**
   * 获取用户的所有任务
   */
  getUserTasks(userId: string): ConversionTask[] {
    return Array.from(this.tasks.values())
      .filter(task => task.userId === userId)
      .sort((a, b) => b.createdAt - a.createdAt)
  }

  /**
   * 获取用户的活动任务数量
   */
  getActiveTaskCount(userId: string): number {
    return this.getUserTasks(userId)
      .filter(task => ['pending', 'processing'].includes(task.status))
      .length
  }

  /**
   * 检查用户是否可以创建新任务
   */
  canCreateTask(userId: string): boolean {
    return this.getActiveTaskCount(userId) < this.maxTasksPerUser
  }

  /**
   * 清理已完成/失败的任务（超过 24 小时）
   */
  cleanupOldTasks(maxAgeHours = 24): number {
    const now = Date.now()
    const maxAge = maxAgeHours * 60 * 60 * 1000
    let cleaned = 0

    for (const [taskId, task] of this.tasks.entries()) {
      if (
        ['completed', 'failed', 'cancelled'].includes(task.status) &&
        (now - task.updatedAt) > maxAge
      ) {
        this.tasks.delete(taskId)
        cleaned++
      }
    }

    if (cleaned > 0) {
      console.log(`清理了 ${cleaned} 个旧转换任务`)
    }

    return cleaned
  }

  /**
   * 获取所有任务（用于监控）
   */
  getAllTasks(): ConversionTask[] {
    return Array.from(this.tasks.values())
      .sort((a, b) => b.createdAt - a.createdAt)
  }

  /**
   * 生成唯一的任务 ID
   */
  private generateTaskId(): string {
    return `conv_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
  }

  /**
   * 销毁服务（清理所有资源）
   */
  destroy(): void {
    this.removeAllListeners()
    this.tasks.clear()
  }
}

// 导出单例
export const conversionProgressService = new ConversionProgressService()

export default conversionProgressService
