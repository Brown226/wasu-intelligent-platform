/**
 * MarkItDown 性能测试脚本
 * 
 * 用于测试文件转换的性能指标：
 * - 并发转换性能
 * - 大文件转换性能
 * - 内存使用情况
 * - CPU 使用率
 * - 响应时间分布
 */

import { MarkItDownService } from '../src/services/markitdownService'
import fs from 'fs'
import path from 'path'
import os from 'os'

interface PerformanceMetrics {
  avgTime: number
  minTime: number
  maxTime: number
  p95Time: number
  p99Time: number
  successRate: number
  totalRequests: number
  failedRequests: number
}

class PerformanceTester {
  private service: MarkItDownService
  private results: number[] = []
  private failures: number = 0

  constructor() {
    this.service = new MarkItDownService()
  }

  /**
   * 创建测试文件
   */
  private createTestFile(size: 'small' | 'medium' | 'large'): string {
    const tempDir = path.join(os.tmpdir(), 'markitdown-perf-tests')
    if (!fs.existsSync(tempDir)) {
      fs.mkdirSync(tempDir, { recursive: true })
    }

    let content: string
    let extension: string

    switch (size) {
      case 'small':
        // 小文件 (<1MB)
        content = 'A'.repeat(500 * 1024)
        extension = 'txt'
        break
      case 'medium':
        // 中等文件 (1-10MB)
        content = 'A'.repeat(5 * 1024 * 1024)
        extension = 'txt'
        break
      case 'large':
        // 大文件 (10-50MB)
        content = 'A'.repeat(20 * 1024 * 1024)
        extension = 'txt'
        break
    }

    const filePath = path.join(tempDir, `perf_test_${size}_${Date.now()}.${extension}`)
    fs.writeFileSync(filePath, content)
    return filePath
  }

  /**
   * 执行单次转换测试
   */
  private async runSingleTest(filePath: string): Promise<number> {
    const startTime = Date.now()
    
    try {
      const result = await this.service.convertFile(filePath, path.basename(filePath))
      const endTime = Date.now()
      
      if (!result.success) {
        this.failures++
      }
      
      return endTime - startTime
    } catch (error) {
      this.failures++
      console.error('转换失败:', error)
      return -1
    }
  }

  /**
   * 执行并发测试
   */
  async runConcurrencyTest(concurrency: number, iterations: number): Promise<PerformanceMetrics> {
    console.log(`\n开始并发测试：${concurrency} 并发，${iterations} 次迭代`)
    
    this.results = []
    this.failures = 0

    const promises: Promise<void>[] = []
    const semaphore = Array(concurrency).fill(0)

    for (let i = 0; i < iterations; i++) {
      const promise = (async () => {
        // 等待可用的并发槽位
        while (semaphore.every(slot => slot === 1)) {
          await new Promise(resolve => setTimeout(resolve, 10))
        }

        const slotIndex = semaphore.findIndex(slot => slot === 0)
        if (slotIndex === -1) return

        semaphore[slotIndex] = 1

        try {
          const filePath = this.createTestFile('small')
          const time = await this.runSingleTest(filePath)
          if (time > 0) {
            this.results.push(time)
          }
          // 清理测试文件
          try { fs.unlinkSync(filePath) } catch (e) {}
        } finally {
          semaphore[slotIndex] = 0
        }
      })()

      promises.push(promise)
    }

    await Promise.all(promises)
    return this.calculateMetrics()
  }

  /**
   * 执行大文件测试
   */
  async runLargeFileTest(): Promise<PerformanceMetrics> {
    console.log('\n开始大文件测试')
    
    this.results = []
    this.failures = 0

    const sizes: Array<'small' | 'medium' | 'large'> = ['small', 'medium', 'large']

    for (const size of sizes) {
      const filePath = this.createTestFile(size)
      console.log(`\n测试 ${size} 文件...`)
      
      const time = await this.runSingleTest(filePath)
      if (time > 0) {
        this.results.push(time)
        console.log(`${size} 文件转换耗时：${time}ms`)
      }

      // 清理测试文件
      try { fs.unlinkSync(filePath) } catch (e) {}
    }

    return this.calculateMetrics()
  }

  /**
   * 执行长时间运行测试（检测内存泄漏）
   */
  async runEnduranceTest(durationMinutes: number): Promise<void> {
    console.log(`\n开始耐久性测试：${durationMinutes} 分钟`)

    const startTime = Date.now()
    let iteration = 0

    while (Date.now() - startTime < durationMinutes * 60 * 1000) {
      const filePath = this.createTestFile('small')
      await this.runSingleTest(filePath)
      try { fs.unlinkSync(filePath) } catch (e) {}
      
      iteration++
      
      if (iteration % 10 === 0) {
        const elapsed = Math.round((Date.now() - startTime) / 1000)
        console.log(`已完成 ${iteration} 次转换，耗时 ${elapsed}秒`)
        
        // 输出内存使用情况
        const memoryUsage = process.memoryUsage()
        console.log('内存使用:', {
          heapUsed: Math.round(memoryUsage.heapUsed / 1024 / 1024) + 'MB',
          heapTotal: Math.round(memoryUsage.heapTotal / 1024 / 1024) + 'MB',
        })
      }

      // 避免过于频繁
      await new Promise(resolve => setTimeout(resolve, 100))
    }

    console.log(`耐久性测试完成：共 ${iteration} 次转换`)
  }

  /**
   * 计算性能指标
   */
  private calculateMetrics(): PerformanceMetrics {
    if (this.results.length === 0) {
      return {
        avgTime: 0,
        minTime: 0,
        maxTime: 0,
        p95Time: 0,
        p99Time: 0,
        successRate: 0,
        totalRequests: 0,
        failedRequests: this.failures,
      }
    }

    const sorted = [...this.results].sort((a, b) => a - b)
    const total = this.results.length + this.failures

    return {
      avgTime: Math.round(this.results.reduce((a, b) => a + b, 0) / this.results.length),
      minTime: sorted[0],
      maxTime: sorted[sorted.length - 1],
      p95Time: sorted[Math.floor(sorted.length * 0.95)],
      p99Time: sorted[Math.floor(sorted.length * 0.99)],
      successRate: Math.round((this.results.length / total) * 100),
      totalRequests: total,
      failedRequests: this.failures,
    }
  }

  /**
   * 销毁测试器
   */
  async destroy(): Promise<void> {
    await this.service.destroy()
  }
}

// 主函数：执行所有测试
async function main() {
  console.log('='.repeat(60))
  console.log('MarkItDown 性能测试')
  console.log('='.repeat(60))

  const tester = new PerformanceTester()

  try {
    // 1. 并发测试
    const concurrencyMetrics = await tester.runConcurrencyTest(5, 20)
    console.log('\n并发测试结果:')
    console.table(concurrencyMetrics)

    // 2. 大文件测试
    const largeFileMetrics = await tester.runLargeFileTest()
    console.log('\n大文件测试结果:')
    console.table(largeFileMetrics)

    // 3. 耐久性测试（可选，耗时较长）
    // await tester.runEnduranceTest(5) // 5 分钟

    console.log('\n' + '='.repeat(60))
    console.log('性能测试完成!')
    console.log('='.repeat(60))
  } catch (error) {
    console.error('测试失败:', error)
  } finally {
    await tester.destroy()
  }
}

// 如果直接运行此文件
if (require.main === module) {
  main().catch(console.error)
}

export default PerformanceTester
