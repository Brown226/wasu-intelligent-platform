# MarkItDown 精简与测试计划

## 目标
精简 MarkItDown 支持的文件格式，只保留以下 6 种必要格式：
- Word (.docx, .doc)
- Excel (.xlsx, .xls)
- Markdown (.md)
- PDF (.pdf)
- PowerPoint (.pptx, .ppt)
- 文本 (.txt)

删除其余不需要的依赖和代码，并进行完整测试。

## 阶段 1: 精简后端配置

### Task 1.1: 精简 MarkItDown Python 依赖
- [ ] 检查当前安装的 Python 包
- [ ] 卸载不必要的包（OCR、音频处理等）
- [ ] 保留必要的包：markitdown, python-docx, openpyxl, python-pptx, pypdf 等
- [ ] 更新 requirements.txt（如果存在）

### Task 1.2: 精简 MarkItDownService 支持的格式
- [ ] 修改 `backend/src/services/markitdownService.ts`
- [ ] 更新 `getSupportedFormats()` 方法，只返回 6 种必要格式
- [ ] 更新 `isFormatSupported()` 方法的检查逻辑
- [ ] 删除或注释掉不必要的格式支持

### Task 1.3: 精简前端支持格式
- [ ] 修改 `frontend/src/services/conversationService.ts`
- [ ] 更新 `getSupportedFormats()` 方法
- [ ] 更新文件类型接受列表（accept 属性）
- [ ] 删除不必要的格式常量

### Task 1.4: 精简环境变量配置
- [ ] 检查 `backend/.env` 文件
- [ ] 删除不必要的 MarkItDown 配置项
- [ ] 保留必要配置：MARKITDOWN_USE_LOCAL, MARKITDOWN_PYTHON_PATH, MARKITDOWN_VENV_PATH

## 阶段 2: 清理不需要的代码

### Task 2.1: 清理 Python 桥接器
- [ ] 检查 `backend/src/utils/pythonBridge.ts`
- [ ] 删除不必要的功能和注释
- [ ] 简化错误处理逻辑
- [ ] 优化代码结构

### Task 2.2: 清理转换服务
- [ ] 检查 `backend/src/services/conversionProgressService.ts`
- [ ] 删除不必要的功能
- [ ] 简化任务管理逻辑

### Task 2.3: 清理前端组件
- [ ] 检查 `frontend/src/components/Chat/MainChat/InputArea.tsx`
- [ ] 删除不必要的格式提示
- [ ] 简化文件类型检查逻辑
- [ ] 优化 UI 显示

## 阶段 3: 安装和验证依赖

### Task 3.1: 清理 Python 虚拟环境
- [ ] 删除现有的虚拟环境 `backend/markitdown-venv`
- [ ] 重新创建虚拟环境
- [ ] 只安装必要的 Python 包

### Task 3.2: 安装必要的 Python 包
- [ ] 安装 markitdown（核心包）
- [ ] 安装 python-docx（Word 支持）
- [ ] 安装 openpyxl（Excel 支持）
- [ ] 安装 python-pptx（PowerPoint 支持）
- [ ] 安装 pypdf 或 pypdf2（PDF 支持）
- [ ] 验证安装成功

### Task 3.3: 验证 MarkItDown 服务
- [ ] 运行 `backend/test-service.ts` 测试脚本
- [ ] 验证 6 种格式都能正常转换
- [ ] 检查转换质量和速度
- [ ] 记录测试结果

## 阶段 4: 使用测试文件进行验证

### Task 4.1: 准备测试文件
- [ ] 使用 `e:\智能化平台项目\智能化平台最终版\docs\测试文件` 目录中的文件
- [ ] 确认测试文件：
  - 智能辅助设计平台 - 软件说明书.docx（Word）
  - 工作总结_presentation.pptx（PPT）
  - 第二届核领域知识管理创新大会暨人工智能大模型应用发展论坛通知文件 -1121v4.pdf（PDF）
  - 其他格式文件（如需要）

### Task 4.2: 后端转换测试
- [ ] 测试 Word 文件转换（智能辅助设计平台 - 软件说明书.docx）
- [ ] 测试 PPT 文件转换（工作总结_presentation.pptx）
- [ ] 测试 PDF 文件转换（第二届核领域知识管理创新大会暨人工智能大模型应用发展论坛通知文件 -1121v4.pdf）
- [ ] 测试 TXT 文件转换（创建测试文件）
- [ ] 测试 Markdown 文件转换（创建测试文件）
- [ ] 测试 Excel 文件转换（如需要，创建测试文件）
- [ ] 记录所有测试结果

### Task 4.3: 前端 UI 测试
- [ ] 启动前端服务（http://localhost:5175）
- [ ] 登录系统
- [ ] 进入聊天界面
- [ ] 上传 Word 文件并验证解析
- [ ] 上传 PPT 文件并验证解析
- [ ] 上传 PDF 文件并验证解析
- [ ] 上传 TXT 文件并验证解析
- [ ] 上传 Markdown 文件并验证解析
- [ ] 上传 Excel 文件并验证解析
- [ ] 验证文件内容正确显示在聊天消息中
- [ ] 验证进度条显示正常
- [ ] 验证重试功能正常
- [ ] 验证清除功能正常

## 阶段 5: 文档和总结

### Task 5.1: 更新文档
- [ ] 更新 `docs/markitdown-integration-guide.md`
- [ ] 记录支持的 6 种文件格式
- [ ] 更新依赖列表
- [ ] 更新配置说明

### Task 5.2: 创建测试报告
- [ ] 记录所有测试结果
- [ ] 记录性能指标（转换时间、成功率等）
- [ ] 记录已知问题和限制
- [ ] 提供使用建议

### Task 5.3: 清理临时文件
- [ ] 删除测试脚本（test-*.ts, test-*.md 等）
- [ ] 清理临时转换结果
- [ ] 整理项目结构

## 验收标准

1. **依赖精简**
   - ✅ 只安装必要的 Python 包
   - ✅ 删除不必要的依赖
   - ✅ 虚拟环境大小合理

2. **功能正常**
   - ✅ 6 种指定格式都能正常上传和转换
   - ✅ 转换质量良好（内容完整、格式正确）
   - ✅ 转换速度合理（<10 秒/文件）

3. **UI 正常**
   - ✅ 前端文件上传功能正常
   - ✅ 进度条显示正确
   - ✅ 文件内容正确显示在聊天消息中
   - ✅ 重试和清除功能正常

4. **代码质量**
   - ✅ 删除了不必要的代码和注释
   - ✅ 代码结构清晰
   - ✅ 没有编译错误和警告

## 时间安排

- 阶段 1: 精简后端配置 - 30 分钟
- 阶段 2: 清理不需要的代码 - 30 分钟
- 阶段 3: 安装和验证依赖 - 30 分钟
- 阶段 4: 使用测试文件进行验证 - 60 分钟
- 阶段 5: 文档和总结 - 30 分钟

**总计**: 约 3 小时

## 风险和挑战

1. **依赖冲突**: 某些 Python 包可能有版本冲突
   - 缓解：使用虚拟环境，仔细选择版本

2. **格式兼容性**: 某些特殊格式可能无法完美转换
   - 缓解：准备多个测试文件，验证常见场景

3. **性能问题**: 大文件转换可能较慢
   - 缓解：设置合理的超时时间，优化进程池配置

## 下一步

开始执行阶段 1：精简后端配置
