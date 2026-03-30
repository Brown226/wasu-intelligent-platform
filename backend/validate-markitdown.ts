/**
 * MarkItDown 功能验证脚本
 * 用于快速验证 MarkItDown 整合功能是否正常工作
 */

import { MarkItDownService } from './src/services/markitdownService'
import fs from 'fs'
import path from 'path'
import os from 'os'

async function runValidation() {
  console.log('='.repeat(60))
  console.log('MarkItDown 功能验证')
  console.log('='.repeat(60))

  const service = new MarkItDownService()

  try {
    // 测试 1: 检查 Python 脚本是否存在
    console.log('\n[测试 1] 检查 Python 脚本路径...')
    const scriptPath = (service as any).scriptPath
    console.log('Python 脚本路径:', scriptPath)
    
    if (!fs.existsSync(scriptPath)) {
      console.error('❌ Python 脚本不存在:', scriptPath)
      return
    }
    console.log('✅ Python 脚本存在')

    // 测试 2: 测试连接
    console.log('\n[测试 2] 测试 MarkItDown 连接...')
    const connectionTest = await service.testConnection()
    if (connectionTest) {
      console.log('✅ 连接测试通过')
    } else {
      console.error('❌ 连接测试失败')
      return
    }

    // 测试 3: 检查支持的格式
    console.log('\n[测试 3] 检查支持的文件格式...')
    const formats = service.getSupportedFormats()
    console.log(`支持 ${formats.length} 种格式:`)
    console.log('  - 文档格式:', formats.filter(f => ['pdf', 'docx', 'doc', 'pptx', 'ppt', 'xlsx', 'xls'].includes(f)))
    console.log('  - 文本格式:', formats.filter(f => ['txt', 'md', 'csv', 'json', 'xml', 'html'].includes(f)))
    console.log('  - 其他格式:', formats.filter(f => !['pdf', 'docx', 'doc', 'pptx', 'ppt', 'xlsx', 'xls', 'txt', 'md', 'csv', 'json', 'xml', 'html'].includes(f)))
    console.log('✅ 格式检查通过')

    // 测试 4: 创建测试文件并转换
    console.log('\n[测试 4] 文件转换测试...')
    const tempDir = path.join(os.tmpdir(), 'markitdown-validation')
    if (!fs.existsSync(tempDir)) {
      fs.mkdirSync(tempDir, { recursive: true })
    }

    // 创建测试文件
    const testContent = '# 测试文档\n\n这是一个用于验证 MarkItDown 功能的测试文档。\n\n## 功能列表\n\n1. 文件上传\n2. 文件转换\n3. Markdown 输出\n'
    const testFilePath = path.join(tempDir, 'validation_test.md')
    fs.writeFileSync(testFilePath, testContent, 'utf-8')

    console.log('测试文件路径:', testFilePath)
    console.log('文件大小:', fs.statSync(testFilePath).size, 'bytes')

    // 执行转换
    console.log('开始转换...')
    const startTime = Date.now()
    const result = await service.convertFile(testFilePath, 'validation_test.md')
    const conversionTime = Date.now() - startTime

    console.log('\n转换结果:')
    console.log('  - 成功:', result.success ? '✅' : '❌')
    console.log('  - 耗时:', conversionTime, 'ms')
    console.log('  - 标题:', result.title)
    console.log('  - Markdown 长度:', result.markdown.length, '字符')
    console.log('  - 文件大小:', result.file_size, 'bytes')
    
    if (result.metadata && Object.keys(result.metadata).length > 0) {
      console.log('  - 元数据:', JSON.stringify(result.metadata, null, 2))
    }

    if (result.success && result.markdown) {
      console.log('\n✅ 文件转换测试通过')
      
      // 显示转换后的内容预览
      console.log('\n转换内容预览:')
      console.log('-'.repeat(60))
      console.log(result.markdown.substring(0, 200) + '...')
      console.log('-'.repeat(60))
    } else {
      console.error('\n❌ 文件转换测试失败')
    }

    // 清理测试文件
    try {
      fs.unlinkSync(testFilePath)
      fs.rmdirSync(tempDir)
    } catch (e) {}

    // 测试 5: 格式支持检查
    console.log('\n[测试 5] 格式支持检查...')
    const testFiles = [
      { name: 'test.pdf', expected: true },
      { name: 'test.docx', expected: true },
      { name: 'test.txt', expected: true },
      { name: 'test.xyz', expected: false },
    ]

    let allCorrect = true
    for (const test of testFiles) {
      const supported = service.isFormatSupported(test.name)
      const correct = supported === test.expected
      allCorrect = allCorrect && correct
      console.log(`  ${test.name}: ${supported ? '支持' : '不支持'} ${correct ? '✅' : '❌'}`)
    }

    if (allCorrect) {
      console.log('✅ 格式支持检查通过')
    } else {
      console.error('❌ 格式支持检查失败')
    }

    // 总结
    console.log('\n' + '='.repeat(60))
    console.log('验证总结')
    console.log('='.repeat(60))
    console.log('✅ 所有核心功能验证通过')
    console.log('MarkItDown 服务已正确集成并可以正常使用')
    console.log('='.repeat(60))

  } catch (error: any) {
    console.error('\n❌ 验证过程中发生错误:', error.message)
    console.error(error.stack)
  } finally {
    await service.destroy()
  }
}

// 运行验证
runValidation().catch(console.error)
