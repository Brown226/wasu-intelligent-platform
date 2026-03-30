import { Request, Response } from 'express'
import { createMaxkbConnector } from '../api_integrations/maxkb.js'
import { createRagflowConnector } from '../api_integrations/ragflow.js'
import { createDifyConnector, uploadFileToDify } from '../api_integrations/dify.js'
import { ConnectorParams } from '../api_integrations/types.js'
import { createConversationLog } from '../services/conversationService.js'
import { setConversationPin, getPinnedConversations } from '../services/conversationPinService.js'
import { setConversationTitle, getConversationTitles } from '../services/conversationTitleService.js'
import { MarkItDownService } from '../services/markitdownService.js'

// MarkItDownService 单例实例
const markItDownService = MarkItDownService.getInstance()
import { AuthRequest } from '../middleware/authMiddleware.js'
import multer from 'multer'
import fs from 'fs'
import path from 'path'
import os from 'os'

// 配置 multer 用于文件上传
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    const tempDir = path.join(os.tmpdir(), 'chat-uploads')
    if (!fs.existsSync(tempDir)) {
      fs.mkdirSync(tempDir, { recursive: true })
    }
    cb(null, tempDir)
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9)
    cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname))
  }
})

const upload = multer({ 
  storage: storage,
  limits: {
    fileSize: 50 * 1024 * 1024 // 50MB 限制
  },
  fileFilter: function (req, file, cb) {
    const allowedMimes = [
      'text/plain',
      'text/markdown',
      'application/pdf',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'application/vnd.ms-excel',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'application/vnd.ms-powerpoint',
      'application/vnd.openxmlformats-officedocument.presentationml.presentation',
      'image/png',
      'image/jpeg',
      'image/jpg',
      'image/webp',
      'image/gif'
    ]
    if (allowedMimes.includes(file.mimetype)) {
      cb(null, true)
    } else {
      cb(new Error('不支持的文件格式'))
    }
  }
})

interface ChatRequest {
  message: string;
  assistantId: string;
  conversationId?: string;
  files?: File[];
  context?: Record<string, any>;
}

function getConnector(platform: string, cfg: ConnectorParams) {
  switch (platform) {
    case 'maxkb':
      return createMaxkbConnector(cfg)
    case 'ragflow':
      return createRagflowConnector(cfg)
    case 'dify':
      return createDifyConnector(cfg)
    default:
      throw new Error(`Unsupported platform: ${platform}`)
  }
}

import { query } from '../utils/db.js'
import { decrypt } from '../utils/crypto.js'
import { config } from '../config/config.js'

async function getConnectorConfig(assistantId?: string, platformConfig?: any) {
  if (assistantId) {
    const result = await query(
      `SELECT platform, api_url, api_key, user_identifier, conversation_id
       FROM secondary_assistants
       WHERE id = $1`,
      [assistantId]
    )
    
    if (result.rows.length === 0) {
      throw new Error(`助手配置不存在：${assistantId}`)
    }
    
    const row = result.rows[0]
    
    let apiKey = ''
    try {
      apiKey = decrypt(row.api_key, config.apiKeySecret)
    } catch (error) {
      console.warn('解密 API Key 失败，使用原始值:', error)
      apiKey = row.api_key
    }
    
    const connectorConfig = {
      platform: row.platform,
      baseUrl: row.api_url,
      apiKey,
      userIdentifier: row.user_identifier,
      chatId: row.conversation_id
    }
    
    return connectorConfig
  }
  
  return platformConfig
}

function createErrorResponse(error: any, defaultMessage: string) {
  let errorMessage = error.message || defaultMessage || '未知错误'
  
  const errorMatch = errorMessage.match(/^(.*?\d+):\s*(.+)$/)
  if (errorMatch && errorMatch[2]) {
    errorMessage = errorMatch[2]
  }
  
  const errorDetails = {
    error: defaultMessage,
    message: errorMessage,
    details: error.message,
    ...(error.code ? { code: error.code } : {}),
    status: error.status || 500
  }
  return errorDetails
}

export class ChatController {
  // 简化：直接处理文件转换，不需要查询工具配置
  private async processFilesWithMarkItDown(files: any[], userId: string): Promise<{ convertedContent: string; conversionErrors: string[] }> {
    const convertedContent: string[] = [];
    const conversionErrors: string[] = [];

    if (!files || files.length === 0) {
      return { convertedContent: '', conversionErrors: [] };
    }

    for (const file of files) {
      try {
        const filePath = file.path || file.url;
        const fileName = file.name || file.originalname || file.filename || 'unknown';

        if (!filePath) {
          conversionErrors.push(`文件 ${fileName} 缺少路径信息`);
          continue;
        }

        const result = await markItDownService.convertFile(filePath, fileName);

        if (result.success && result.markdown) {
          convertedContent.push(`\n\n## 文档：${result.title || fileName}\n\n${result.markdown}`);
        } else {
          conversionErrors.push(`文件 ${fileName} 转换失败：${result.error || '未知错误'}`);
        }
      } catch (error: any) {
        console.error(`文件转换错误:`, error);
        const fileName = file.name || file.originalname || file.filename || 'unknown';
        conversionErrors.push(`文件 ${fileName} 转换出错：${error.message}`);
      }
    }

    return { convertedContent: convertedContent.join('\n\n'), conversionErrors };
  }

  private handleStreamResponse(
    response: any, 
    res: Response, 
    messageContent: string, 
    userId: string, 
    assistantId: string, 
    conversationId?: string,
    attachments?: any[],
    metadata?: any
  ) {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');

    let fullResponse = '';
    let buffer = '';
    
    response.stream.on('data', (chunk: Buffer) => {
      const dataStr = chunk.toString('utf-8');
      
      if (/^\s*\[0x[0-9a-fA-F]+(\s+0x[0-9a-fA-F]+)*\s*\]$/.test(dataStr.trim())) {
        return;
      }
      
      const lines = dataStr.split(/\n/);
      
      for (const line of lines) {
        const trimmedLine = line.trim();
        
        if (!trimmedLine || trimmedLine.startsWith(':')) {
          continue;
        }
        
        let jsonPart = trimmedLine;
        let isSSEFormat = false;
        
        if (trimmedLine.startsWith('data: ')) {
          jsonPart = trimmedLine.slice(6).trim();
          isSSEFormat = true;
        }
        
        if (jsonPart && jsonPart !== '[DONE]') {
          try {
            const jsonObj = JSON.parse(jsonPart);
            
            if ((jsonObj.event === 'message' || jsonObj.event === 'agent_message') && jsonObj.answer) {
              fullResponse += jsonObj.answer;
              res.write(`data: ${JSON.stringify({ content: jsonObj.answer })}\n\n`);
            } else if (jsonObj.content) {
              fullResponse += jsonObj.content;
              res.write(`data: ${JSON.stringify({ content: jsonObj.content })}\n\n`);
            } else if (!isSSEFormat) {
              res.write(`data: ${JSON.stringify(jsonObj)}\n\n`);
            }
            
            if (jsonObj.event === 'message_file' && jsonObj.url) {
              res.write(`data: ${JSON.stringify({ 
                type: 'file', 
                content: jsonObj.url, 
                fileName: jsonObj.type 
              })}\n\n`);
            }
            
          } catch (error) {
            console.error('JSON 解析错误:', error);
          }
        } else if (isSSEFormat && jsonPart === '[DONE]') {
          res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
        }
      }
    });

    response.stream.on('end', async () => {
      res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
      res.end();
      
      try {
        await createConversationLog(
          conversationId || '', 
          userId, 
          assistantId, 
          messageContent, 
          fullResponse,
          attachments,
          metadata
        );
      } catch (logError) {
        console.error('保存对话日志失败:', logError);
      }
    });

    response.stream.on('error', (error: Error) => {
      console.error('流式响应错误:', error);
      // 检查响应是否已发送，避免重复发送
      if (!res.headersSent) {
        res.status(500).json(createErrorResponse(error, '流式响应错误'));
      }
    });
  }

  async updateConversation(req: Request, res: Response) {
    try {
      const { 
        message, content, 
        assistantId, assistant_id, 
        conversationId, conversation_id, 
        files = [], 
        context = {},
        title,
        is_pinned
      } = req.body;
      const userId = (req as AuthRequest).user?.id || 'anonymous';

      const actualMessage = message || content;
      const actualAssistantId = assistantId || assistant_id;
      const actualConversationId = conversationId || conversation_id;

      if (is_pinned !== undefined && actualConversationId && actualAssistantId) {
        await setConversationPin(userId, actualConversationId, actualAssistantId, is_pinned);
        
        return res.json({ 
          success: true, 
          message: is_pinned ? '对话已置顶' : '已取消置顶',
          data: {
            conversationId: actualConversationId,
            isPinned: is_pinned
          }
        });
      }
      
      if (title !== undefined && actualConversationId && actualAssistantId) {
        await setConversationTitle(userId, actualConversationId, actualAssistantId, title);

        return res.json({
          success: true,
          message: '对话标题已更新',
          data: {
            conversationId: actualConversationId,
            title
          }
        });
      }

      let processedMessage = actualMessage;
      let conversionErrors: string[] = [];

      if (files && files.length > 0) {
        const { convertedContent, conversionErrors: errors } = await this.processFilesWithMarkItDown(files, userId);
        conversionErrors = errors;
        
        if (convertedContent) {
          processedMessage = `${actualMessage}\n\n${convertedContent}`;
        }
      }

      const connectorConfig = await getConnectorConfig(actualAssistantId);
      const connector = getConnector(connectorConfig.platform, connectorConfig);
      
      const response = await connector.chat({
        message: processedMessage,
        conversationId: actualConversationId,
        userId,
        context
      });

      // 构建附件和元数据
      const attachments = files.map((f: any) => ({
        id: f.id || `file_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        name: f.name || f.originalname || '未知文件',
        type: f.type || f.mimetype || 'application/octet-stream',
        size: f.size || 0,
        url: f.url || f.path || ''
      }));
      
      const metadata = {
        fileContext: files.map((f: any) => ({
          fileName: f.name || f.originalname || '未知文件',
          fileSize: f.size ? `${(f.size / (1024 * 1024)).toFixed(2)}MB` : ''
        }))
      };

      if (response.stream) {
        this.handleStreamResponse(response, res, actualMessage, userId, actualAssistantId, actualConversationId, attachments, metadata);
      } else {
        const responseData = { ...response };
        if (conversionErrors.length > 0) {
          responseData.conversionErrors = conversionErrors;
        }
        res.json(responseData);
        try {
          await createConversationLog(
            actualConversationId || '', 
            userId, 
            actualAssistantId, 
            actualMessage, 
            response.content || response.answer || '',
            attachments,
            metadata
          );
        } catch (logError) {
          console.error('保存对话日志失败:', logError);
        }
      }
    } catch (error: any) {
      console.error('聊天请求处理错误:', error);
      res.status(500).json(createErrorResponse(error, '聊天请求处理错误'));
    }
  }

  async getConversationHistory(req: Request, res: Response) {
    try {
      const { assistantId, conversationId } = req.query;
      const userId = (req as AuthRequest).user?.id || 'anonymous';

      const connectorConfig = await getConnectorConfig(assistantId as string);
      const connector = getConnector(connectorConfig.platform, connectorConfig);
      
      const history = await connector.getConversationHistory(conversationId as string, userId);
      res.json(history);
    } catch (error: any) {
      console.error('获取会话历史错误:', error);
      res.status(500).json(createErrorResponse(error, '获取会话历史错误'));
    }
  }

  async listConversations(req: Request, res: Response) {
    try {
      const { assistantId, assistant_id } = req.query;
      const userId = (req as AuthRequest).user?.id || 'anonymous';
      const actualAssistantId = assistantId as string || assistant_id as string;

      const connectorConfig = await getConnectorConfig(actualAssistantId);
      const connector = getConnector(connectorConfig.platform, connectorConfig);

      const conversations = await connector.listConversations({
        userId,
        assistantId: actualAssistantId,
        limit: 20
      });

      const pinnedConversations = await getPinnedConversations(userId, actualAssistantId);
      const pinnedConversationIds = new Set(pinnedConversations.map(pin => pin.conversation_id));

      const customTitles = await getConversationTitles(userId, actualAssistantId);
      const titleMap = new Map(customTitles.map(t => [t.conversation_id, t.title]));

      const conversationsWithPinStatus = conversations.map(conv => ({
        ...conv,
        isPinned: pinnedConversationIds.has(conv.id),
        title: titleMap.has(conv.id) ? titleMap.get(conv.id)! : (conv.title || '新对话')
      }));

      conversationsWithPinStatus.sort((a, b) => {
        if (a.isPinned !== b.isPinned) {
          return a.isPinned ? -1 : 1;
        }
        const aTime = new Date(a.updatedAt).getTime();
        const bTime = new Date(b.updatedAt).getTime();
        return bTime - aTime;
      });

      res.json(conversationsWithPinStatus);
    } catch (error: any) {
      console.error('列出会话错误:', error);
      res.status(500).json(createErrorResponse(error, '列出会话错误'));
    }
  }

  async deleteConversation(req: Request, res: Response) {
    try {
      const { assistantId, assistant_id, conversationId, conversation_id } = req.query;
      const userId = (req as AuthRequest).user?.id || 'anonymous';
      const actualAssistantId = assistantId as string || assistant_id as string;
      const actualConversationId = conversationId as string || conversation_id as string;

      if (!actualAssistantId) {
        res.status(400).json(createErrorResponse(new Error('缺少 assistant_id 参数'), '参数错误'));
        return;
      }
      if (!actualConversationId) {
        res.status(400).json(createErrorResponse(new Error('缺少 conversation_id 参数'), '参数错误'));
        return;
      }

      try {
        const connectorConfig = await getConnectorConfig(actualAssistantId);
        const connector = getConnector(connectorConfig.platform, connectorConfig);
        
        const result = await connector.deleteConversation(actualConversationId, userId);
        res.json(result);
      } catch (configError: any) {
        console.error('获取助手配置或删除会话失败:', configError);
        if (configError.message.includes('助手配置不存在')) {
          res.status(404).json(createErrorResponse(configError, '助手配置不存在'));
        } else {
          res.status(500).json(createErrorResponse(configError, '删除会话错误'));
        }
      }
    } catch (error: any) {
      console.error('删除会话错误:', error);
      res.status(500).json(createErrorResponse(error, '删除会话错误'));
    }
  }

  async sendMessage(req: Request, res: Response) {
    try {
      const { 
        message, content, 
        assistantId, assistant_id, 
        conversationId, conversation_id, 
        files = [], 
        context = {} 
      } = req.body;
      const userId = (req as AuthRequest).user?.id || 'anonymous';

      const actualMessage = message || content;
      const actualAssistantId = assistantId || assistant_id;
      const actualConversationId = conversationId || conversation_id;

      if (!actualMessage) {
        throw new Error('消息内容不能为空')
      }
      if (!actualAssistantId) {
        throw new Error('助手 ID 不能为空')
      }

      let processedMessage = actualMessage;
      let conversionErrors: string[] = [];

      if (files && files.length > 0) {
        const { convertedContent, conversionErrors: errors } = await this.processFilesWithMarkItDown(files, userId);
        conversionErrors = errors;
        
        if (convertedContent) {
          processedMessage = `${actualMessage}\n\n${convertedContent}`;
        }
      }

      const connectorConfig = await getConnectorConfig(actualAssistantId);
      connectorConfig.userIdentifier = userId;
      const connector = getConnector(connectorConfig.platform, connectorConfig);
      
      const response = await connector.chat({
        message: processedMessage,
        conversationId: actualConversationId,
        userId,
        context
      });

      // 构建附件和元数据
      const attachments = files.map((f: any) => ({
        id: f.id || `file_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        name: f.name || f.originalname || '未知文件',
        type: f.type || f.mimetype || 'application/octet-stream',
        size: f.size || 0,
        url: f.url || f.path || ''
      }));
      
      const metadata = {
        fileContext: files.map((f: any) => ({
          fileName: f.name || f.originalname || '未知文件',
          fileSize: f.size ? `${(f.size / (1024 * 1024)).toFixed(2)}MB` : ''
        }))
      };

      if (response.stream) {
        this.handleStreamResponse(response, res, actualMessage, userId, actualAssistantId, actualConversationId, attachments, metadata);
      } else {
        const responseData = { ...response };
        if (conversionErrors.length > 0) {
          responseData.conversionErrors = conversionErrors;
        }
        res.json(responseData);
        try {
          await createConversationLog(
            actualConversationId || '', 
            userId, 
            actualAssistantId, 
            actualMessage, 
            response.content || response.answer || '',
            attachments,
            metadata
          );
        } catch (logError) {
          console.error('保存对话日志失败:', logError);
        }
      }
    } catch (error: any) {
      console.error('发送消息错误:', error);
      res.status(500).json(createErrorResponse(error, '发送消息错误'));
    }
  }

  async listMessages(req: Request, res: Response) {
    try {
      const { assistantId, assistant_id, conversationId, conversation_id } = req.query;
      const userId = (req as AuthRequest).user?.id || 'anonymous';
      const actualAssistantId = assistantId as string || assistant_id as string;
      const actualConversationId = conversationId as string || conversation_id as string;

      if (!actualAssistantId) {
        throw new Error('助手 ID 不能为空')
      }
      if (!actualConversationId) {
        throw new Error('会话 ID 不能为空')
      }

      const connectorConfig = await getConnectorConfig(actualAssistantId);
      const connector = getConnector(connectorConfig.platform, connectorConfig);
      
      const history = await connector.getConversationHistory(actualConversationId, userId);
      res.json(history);
    } catch (error: any) {
      console.error('获取消息列表错误:', error);
      res.status(500).json(createErrorResponse(error, '获取消息列表错误'));
    }
  }

  async uploadFile(req: Request, res: Response) {
    try {
      upload.single('file')(req, res, async (err) => {
        if (err) {
          console.error('文件上传错误:', err);
          return res.status(400).json(createErrorResponse(err, '文件上传失败'));
        }

        if (!req.file) {
          return res.status(400).json(createErrorResponse(new Error('没有上传文件'), '请选择要上传的文件'));
        }

        const { assistantId, assistant_id } = req.body;
        const actualAssistantId = assistantId || assistant_id;
        const userId = (req as AuthRequest).user?.id || 'anonymous';

        if (!actualAssistantId) {
          fs.unlinkSync(req.file.path);
          return res.status(400).json(createErrorResponse(new Error('缺少助手 ID'), '参数错误'));
        }

        try {
          const connectorConfig = await getConnectorConfig(actualAssistantId);
          
          if (connectorConfig.platform !== 'dify') {
            fs.unlinkSync(req.file.path);
            return res.status(400).json(createErrorResponse(new Error('该平台不支持文件上传'), '文件上传失败'));
          }

          const uploadResult = await uploadFileToDify(
            connectorConfig.baseUrl,
            connectorConfig.apiKey,
            userId,
            req.file.path,
            req.file.originalname
          );

          fs.unlinkSync(req.file.path);

          res.json({
            success: true,
            file: uploadResult
          });

        } catch (uploadError: any) {
          if (fs.existsSync(req.file.path)) {
            fs.unlinkSync(req.file.path);
          }
          console.error('文件上传到 Dify 失败:', uploadError);
          res.status(500).json(createErrorResponse(uploadError, '文件上传失败'));
        }
      });
    } catch (error: any) {
      console.error('文件上传处理错误:', error);
      res.status(500).json(createErrorResponse(error, '文件上传失败'));
    }
  }

  // 简化：直接调用 MarkItDownService，不需要查询工具配置
  async convertFile(req: Request, res: Response) {
    try {
      if (!req.file) {
        return res.status(400).json(createErrorResponse(new Error('没有上传文件'), '请选择要上传的文件'));
      }

      const userId = (req as AuthRequest).user?.id || 'anonymous';
      const result = await markItDownService.convertStream(req.file.buffer, req.file.originalname);

      if (result.success && result.markdown) {
        res.json({
          success: true,
          data: {
            markdown: result.markdown,
            title: result.title || req.file.originalname,
            metadata: result.metadata || {},
            file_size: req.file.size,
            conversion_time: result.conversion_time
          }
        });
      } else {
        res.status(500).json({
          success: false,
          error: {
            type: 'CONVERSION_ERROR',
            message: result.error || '文件转换失败'
          }
        });
      }
    } catch (error: any) {
      console.error('文件转换错误:', error);
      res.status(500).json(createErrorResponse(error, '文件转换错误'));
    }
  }

  async reverseConvert(req: Request, res: Response) {
    let content: string
    let output_format: string
    
    if (req.body.content && req.body.output_format) {
      content = req.body.content
      output_format = req.body.output_format
    } else if (req.file) {
      if (req.file.buffer) {
        content = req.file.buffer.toString('utf-8')
      } else {
        return res.status(400).json(createErrorResponse(new Error('无法解析文件内容'), '文件格式错误'))
      }
      output_format = req.body.output_format
    } else {
      return res.status(400).json(createErrorResponse(new Error('缺少 content 参数'), '请提供要转换的内容'))
    }

    if (!content || !content.trim()) {
      return res.status(400).json(createErrorResponse(new Error('内容为空'), '请提供有效的 Markdown 内容'))
    }

    if (!output_format) {
      return res.status(400).json(createErrorResponse(new Error('缺少 output_format 参数'), '请指定输出格式'))
    }

    const userId = (req as AuthRequest).user?.id || 'anonymous';
    
    try {
      const result = await markItDownService.reverseConvert(content, output_format);

      res.setHeader('Content-Type', 'application/octet-stream');
      res.setHeader('Content-Disposition', `attachment; filename="${encodeURIComponent(result.filename)}"`);
      res.send(result.buffer);
    } catch (error: any) {
      console.error('逆向转换错误:', error);
      res.status(500).json(createErrorResponse(error, '逆向转换失败'));
    }
  }
}

const chatController = new ChatController();

export const updateConversation = chatController.updateConversation.bind(chatController);
export const listConversations = chatController.listConversations.bind(chatController);
export const sendMessage = chatController.sendMessage.bind(chatController);
export const listMessages = chatController.listMessages.bind(chatController);
export const deleteConversation = chatController.deleteConversation.bind(chatController);
export const uploadFile = chatController.uploadFile.bind(chatController);
export const convertFile = chatController.convertFile.bind(chatController);
export const reverseConvert = chatController.reverseConvert.bind(chatController);

export default chatController;
