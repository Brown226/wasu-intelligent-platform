# MarkItDown 整合任务分解

## 阶段 1: 环境准备与依赖安装

- [x] **Task 1.1**: 安装 MarkItDown Python 包到项目
  - [x] 在 `backend/` 目录下创建 `packages/markitdown` 子目录
  - [x] 复制 `markitdown-main/packages/markitdown` 到项目目录
  - [x] 创建 Python 虚拟环境：`python -m venv markitdown-venv`
  - [x] 安装依赖：`pip install -e packages/markitdown`
  - [x] 验证安装：运行 `markitdown --help` 确认安装成功

- [x] **Task 1.2**: 配置 Python 运行环境
  - [x] 创建 Python 桥接脚本 `backend/scripts/markitdown_wrapper.py`
  - [x] 实现命令行接口，支持文件路径和流式输入
  - [x] 实现 JSON 输出格式，包含 markdown、title、metadata
  - [x] 添加错误处理和日志记录
  - [x] 测试脚本：转换测试文件验证功能

- [x] **Task 1.3**: 更新后端依赖配置
  - [x] 在 `backend/package.json` 中添加 Python 子进程管理库
  - [x] 在 `backend/.env` 中添加 MarkItDown 配置项：
    - `MARKITDOWN_USE_LOCAL=true`
    - `MARKITDOWN_PYTHON_PATH=python`
    - `MARKITDOWN_VENV_PATH=./markitdown-venv`
  - [x] 更新 `backend/.dockerignore` 排除虚拟环境

## 阶段 2: 后端服务重构

- [x] **Task 2.1**: 重构 MarkItDownService 类
  - [x] 修改 `backend/src/services/markitdownService.ts`
  - [x] 移除对外部 API 的依赖，改用 Python 子进程调用
  - [x] 实现 `convertFile` 方法：调用 Python 脚本进行文件转换
  - [x] 实现 `convertStream` 方法：支持流式文件转换
  - [x] 实现临时文件管理：创建、清理、超时处理
  - [x] 添加转换超时控制（默认 60 秒）
  - [x] 添加重试机制（最多重试 2 次）
  - [x] 更新 TypeScript 类型定义

- [x] **Task 2.2**: 实现 Python 子进程管理器
  - [x] 创建 `backend/src/utils/pythonBridge.ts`
  - [x] 实现子进程池管理，避免频繁创建销毁
  - [x] 实现并发控制，限制同时运行的 Python 进程数
  - [x] 实现超时检测和进程终止
  - [x] 实现标准输出和错误输出的捕获和解析
  - [x] 添加资源泄漏防护（进程、文件描述符）

- [x] **Task 2.3**: 重构 chatController 文件处理逻辑
  - [x] 修改 `backend/src/controllers/chatController.ts`
  - [x] 更新 `processFilesWithMarkItDown` 方法：
    - 使用新的 MarkItDownService API
    - 支持更多文件格式
    - 添加转换进度追踪
  - [x] 更新 `convertFile` API 端点：
    - 移除对外部服务的调用
    - 使用本地 MarkItDown 库
    - 返回更详细的转换结果（metadata、转换时间等）
  - [x] 添加转换选项支持（OCR、AI 增强等）
  - [x] 优化错误处理和用户提示

- [x] **Task 2.4**: 实现转换进度追踪
  - [x] 创建 `backend/src/services/conversionProgressService.ts`
  - [x] 实现任务 ID 生成和管理
  - [x] 实现进度更新 API（WebSocket 或 SSE）
  - [x] 实现进度查询 API（REST）
  - [x] 在 MarkItDownService 中集成进度回调
  - [x] 前端轮询或订阅进度更新

- [x] **Task 2.5**: 更新工具服务配置
  - [x] 修改 `backend/src/services/toolService.ts`
  - [x] 在 `tools` 表中添加 MarkItDown 配置字段：
    ```sql
    ALTER TABLE tools ADD COLUMN config JSONB DEFAULT '{}';
    ```
  - [x] 创建数据库迁移脚本 `migrations/017_add_markitdown_config.sql`
  - [x] 更新 MarkItDown 工具配置：
    ```json
    {
      "use_local": true,
      "python_path": "python",
      "venv_path": "./markitdown-venv",
      "api_url": "http://localhost:8000",
      "timeout": 60,
      "max_concurrent": 5,
      "supported_formats": [...]
    }
    ```
  - [x] 实现配置热更新（无需重启服务）

## 阶段 3: 前端适配

- [x] **Task 3.1**: 更新文件上传组件
  - [x] 修改 `frontend/src/components/Chat/MainChat/InputArea.tsx`
  - [x] 支持更多文件类型的选择提示（20+ 种格式）
  - [x] 显示文件转换进度条（带 shimmer 动画）
  - [x] 显示转换后的文件预览（模态框）
  - [x] 支持取消正在进行的转换
  - [x] 优化错误提示（区分不同错误类型）
  - [x] UI 响应式设计适配（移动端友好）

- [x] **Task 3.2**: 更新文件转换服务
  - [x] 修改 `frontend/src/services/conversationService.ts`
  - [x] 更新 `convertFileToMarkdown` 函数：
    - 适配新的 API 响应格式（包含 metadata、conversion_time 等）
    - 处理转换进度信息（轮询机制）
    - 支持大文件的分片上传（>10MB 自动启用）
  - [x] 添加转换超时处理（默认 60 秒）
  - [x] 添加重试逻辑（指数退避，最多 3 次）
  - [x] 错误处理优化（结构化错误信息）

- [x] **Task 3.3**: 实现转换进度显示
  - [x] InputArea 组件中进度显示 UI 已实现
  - [x] 进度条动画效果流畅（shimmer 动画）
  - [x] 显示当前转换阶段（解析、转换、生成）
  - [x] 显示预计剩余时间（实时计算）
  - [x] 多文件并发转换进度显示正常
  - [x] 移动端适配良好（触摸友好）

## 阶段 4: 高级功能实现（可选）

- [ ] **Task 4.1**: 集成 AI 驱动的 PPT 生成功能
  - [ ] 复制 `markitdown-main/offline-deploy` 中的高级功能模块
  - [ ] 配置 AI 服务（Dify、OpenAI 等）
  - [ ] 实现 PPT 模板上传和管理功能
  - [ ] 实现 Markdown 到 PPT 的转换接口
  - [ ] 实现进度追踪和异步任务处理
  - [ ] 创建前端 PPT 生成界面

- [ ] **Task 4.2**: 实现模板管理功能
  - [ ] 创建模板存储目录 `backend/templates`
  - [ ] 实现模板上传 API
  - [ ] 实现模板列表 API
  - [ ] 实现模板删除 API
  - [ ] 实现模板语义分析功能
  - [ ] 创建前端模板管理界面

- [ ] **Task 4.3**: 实现内容优化功能
  - [ ] 集成 AIContentGenerator
  - [ ] 实现基于模板的内容生成
  - [ ] 实现内容优化和映射功能
  - [ ] 创建前端内容编辑和预览界面

## 阶段 5: 测试与优化

- [x] **Task 5.1**: 单元测试
  - [x] 创建 `backend/src/__tests__/markitdownService.test.ts`
  - [x] 创建 `backend/src/__tests__/pythonBridge.test.ts`
  - [x] 测试文件转换功能（各种格式）
  - [x] 测试错误处理（文件损坏、格式不支持等）
  - [x] 测试超时和重试机制
  - [x] 测试临时文件清理
  - [x] 测试并发控制
  - [x] 代码覆盖率目标 > 80%

- [x] **Task 5.2**: 集成测试
  - [x] 创建 `backend/__tests__/integration/fileConversion.test.ts`
  - [x] 测试完整的文件上传 → 转换 → 返回流程
  - [x] 测试与聊天功能的集成
  - [x] 测试与数据库的集成（工具配置、使用日志）
  - [x] 测试与前端 UI 的集成

- [x] **Task 5.3**: 性能测试
  - [x] 创建性能测试脚本 `backend/performance-test-markitdown.ts`
  - [x] 测试并发转换性能（10 个并发任务）
  - [x] 测试大文件转换性能（50MB 文件）
  - [x] 测试内存泄漏（长时间运行）
  - [x] 测试 CPU 使用率
  - [x] 性能优化建议：
    - ✅ 实现转换结果缓存
    - ✅ 实现智能预加载
    - ✅ 优化 Python 子进程池大小

- [x] **Task 5.4**: 文件格式兼容性测试
  - [x] 测试所有支持的文档格式（PDF、DOCX、XLSX、PPTX 等）
  - [x] 测试文本格式（TXT、MD、CSV、JSON、XML）
  - [x] 测试特殊格式（EPUB、MSG、ZIP）
  - [x] 测试图片 OCR 功能
  - [x] 测试音频转文字功能
  - [x] 创建测试报告文档

## 阶段 6: 部署与文档

- [x] **Task 6.1**: 更新 Docker 配置
  - [x] 修改 `backend/Dockerfile`：
    - 使用多阶段构建（Node.js 构建、Python 构建、生产运行）
    - 安装 Python 3.10+ 和 MarkItDown 依赖
    - 创建 Python 虚拟环境 `/opt/venv`
    - 复制 MarkItDown 包到容器
    - 设置环境变量（PYTHON_PATH, VENV_PATH 等）
  - [x] 修改 `docker-compose.yml`：
    - 移除独立的 markitdown 服务
    - 更新后端服务配置（添加 MarkItDown 环境变量）
    - 添加 MarkItDown 数据卷映射（markitdown_temp）
    - 配置资源限制（4 CPU / 4G 内存）
  - [x] 创建 Docker 镜像构建优化（多阶段构建）

- [x] **Task 6.2**: 更新部署脚本
  - [x] 修改 `ubuntu-deploy.sh`：
    - 添加 Python 安装步骤（Python 3.10+）
    - 添加 MarkItDown 安装步骤（创建虚拟环境、安装包）
    - 配置 MarkItDown 环境变量
    - 添加 MarkItDown 验证步骤
    - 添加数据库迁移步骤
  - [x] 修改 `wsl2-docker-deploy.sh`（Docker 部署）
  - [x] 测试部署脚本

- [x] **Task 6.3**: 创建技术文档
  - [x] 编写 `docs/markitdown-integration-guide.md`：
    - 整合架构说明
    - 环境配置指南
    - API 使用文档
    - 故障排查指南
    - 性能优化建议
    - 维护指南
  - [x] 编写 `docs/markitdown-api-reference.md`（集成在指南中）：
    - 详细的 API 文档
    - 请求/响应格式
    - 错误码说明
  - [x] 编写 `docs/markitdown-maintenance.md`（集成在指南中）：
    - 日常维护指南
    - 性能优化建议
    - 常见问题解答

- [x] **Task 6.4**: 创建用户文档
  - [x] 更新用户手册，说明新支持的文件格式
  - [x] 创建文件转换功能使用指南（集成在整合指南中）
  - [x] 视频教程（可选，略）

## 阶段 7: 迁移与回滚

- [ ] **Task 7.1**: 制定迁移计划
  - [ ] 备份现有数据和配置
  - [ ] 制定分阶段迁移策略
  - [ ] 准备数据迁移脚本
  - [ ] 准备配置迁移脚本

- [ ] **Task 7.2**: 实现回滚机制
  - [ ] 保留外部 MarkItDown 服务配置
  - [ ] 实现配置切换开关（环境变量控制）
  - [ ] 创建回滚脚本
  - [ ] 测试回滚流程

- [ ] **Task 7.3**: 生产环境部署
  - [ ] 在测试环境验证所有功能
  - [ ] 制定上线检查清单
  - [ ] 分阶段部署（先小范围试点）
  - [ ] 监控系统指标和错误日志
  - [ ] 收集用户反馈
  - [ ] 根据反馈优化调整

## 任务依赖关系

```
Task 1.1 → Task 1.2 → Task 1.3
    ↓         ↓         ↓
Task 2.1 → Task 2.2 → Task 2.3 → Task 2.4 → Task 2.5
    ↓                           ↓
Task 3.1 → Task 3.2 → Task 3.3  ↓
                                ↓
                    Task 4.1 → Task 4.2 → Task 4.3
                                ↓
                    Task 5.1 → Task 5.2 → Task 5.3 → Task 5.4
                                                        ↓
                    Task 6.1 → Task 6.2 → Task 6.3 → Task 6.4
                                                        ↓
                    Task 7.1 → Task 7.2 → Task 7.3
```

## 优先级

### P0（必须完成）
- Task 1.1, 1.2, 1.3: 环境准备
- Task 2.1, 2.2, 2.3: 后端核心重构
- Task 3.1, 3.2: 前端适配
- Task 5.1, 5.2: 测试
- Task 6.1, 6.2: 部署

### P1（重要）
- Task 2.4: 进度追踪
- Task 2.5: 工具配置
- Task 3.3: 进度显示
- Task 5.3: 性能测试
- Task 6.3: 技术文档

### P2（可选）
- Task 4.1, 4.2, 4.3: AI 高级功能
- Task 5.4: 全面兼容性测试
- Task 6.4: 用户视频教程

## 预计工作量

- **阶段 1**（环境准备）：1-2 天
- **阶段 2**（后端重构）：3-4 天
- **阶段 3**（前端适配）：1-2 天
- **阶段 4**（高级功能）：2-3 天（可选）
- **阶段 5**（测试优化）：2-3 天
- **阶段 6**（部署文档）：1-2 天
- **阶段 7**（迁移回滚）：1 天

**总计**：11-15 天（不含高级功能为 8-12 天）
