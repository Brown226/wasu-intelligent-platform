import { Request, Response } from 'express';
import { default as maxkbService } from '../api_integrations/maxkb';
import { createDifyConnector } from '../api_integrations/dify';
import { createRagflowConnector } from '../api_integrations/ragflow';
import { createSqlbotConnector } from '../api_integrations/sqlbot';
import conversationService from '../services/conversationService';
import { ConnectorParams } from '../api_integrations/types';

interface ChatRequest {
  message: string;
  assistantId: string;
  conversationId?: string;
  files?: Array<{ name: string; content: string; type: string }>;
  context?: any;
}

const getConnectorConfig = (assistantId: string, userId: string): ConnectorParams => {
  const assistantType = assistantId.split(':')[0];
  const baseUrl = process.env[`${assistantType.toUpperCase()}_BASE_URL`] || '';
  const apiKey = process.env[`${assistantType.toUpperCase()}_API_KEY`] || '';

  return {
    platform: assistantType,
    baseUrl,
    apiKey,
    userIdentifier: userId
  };
};

class ChatController {
  async handleChatRequest(req: Request, res: Response) {
    try {
      const { message, assistantId, conversationId, files = [], context = {} } = req.body as ChatRequest;
      const userId = (req as any).user?.id || 'anonymous';

      let response;

      if (conversationId) {
        await conversationService.getConversation(conversationId);
      }

      const assistantType = assistantId.split(':')[0];

      switch (assistantType) {
        case 'maxkb':
          response = await maxkbService.chat({
            message,
            assistantId,
            conversationId,
            userId,
            files,
            context
          });
          break;
        case 'dify': {
          const config = getConnectorConfig(assistantId, userId);
          const connector = createDifyConnector(config);
          response = await connector.chat({ message, assistantId, conversationId, userId, files, context });
          break;
        }
        case 'ragflow': {
          const config = getConnectorConfig(assistantId, userId);
          const connector = createRagflowConnector(config);
          response = await connector.chat({ message, assistantId, conversationId, userId, files, context });
          break;
        }
        case 'sqlbot': {
          const config = getConnectorConfig(assistantId, userId);
          const connector = createSqlbotConnector(config);
          response = await connector.chat({ message, assistantId, conversationId, userId, files, context });
          break;
        }
        default:
          return res.status(400).json({ error: '不支持的助手类型' });
      }

      if (response.stream) {
        res.setHeader('Content-Type', 'text/event-stream');
        res.setHeader('Cache-Control', 'no-cache');
        res.setHeader('Connection', 'keep-alive');

        if (assistantType === 'maxkb') {
          let buffer = '';

          response.stream.on('data', (chunk: Buffer) => {
            try {
              buffer += chunk.toString('utf-8');
              const messages = buffer.split('\n\n');
              buffer = messages.pop() || '';

              for (const msg of messages) {
                if (!msg.trim()) continue;

                const lines = msg.split('\n');
                let data = '';

                for (const line of lines) {
                  const trimmedLine = line.trim();
                  if (trimmedLine.startsWith('data:')) {
                    data += trimmedLine.slice(5).trim();
                  }
                }

                if (data) {
                  try {
                    const jsonData = JSON.parse(data);
                    if (jsonData.answer) {
                      res.write(`data: ${JSON.stringify({ text: jsonData.answer })}\n\n`);
                    }
                    if (jsonData.done) {
                      res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
                      res.end();
                      return;
                    }
                  } catch (parseError) {
                    res.write(`data: ${JSON.stringify({ text: data })}\n\n`);
                  }
                }
              }
            } catch (error) {
              console.error('处理 MaxKB 流时出错:', error);
              res.write(`data: ${JSON.stringify({ error: '处理流时出错' })}\n\n`);
              res.end();
            }
          });
        } else {
          response.stream.on('data', (chunk: Buffer) => {
            res.write(`data: ${chunk.toString('utf-8')}\n\n`);
          });
        }

        response.stream.on('end', () => {
          res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
          res.end();
        });

        response.stream.on('error', (error: Error) => {
          console.error('流式响应错误:', error);
          res.status(500).json({ error: '流式响应错误' });
        });
      } else {
        res.json(response);
      }
    } catch (error) {
      console.error('聊天请求处理错误:', error);
      res.status(500).json({ error: '聊天请求处理错误' });
    }
  }

  async getConversationHistory(req: Request, res: Response) {
    try {
      const { conversationId, assistantId } = req.params;
      const userId = (req as any).user?.id || 'anonymous';

      const assistantType = assistantId.split(':')[0];
      let history;

      switch (assistantType) {
        case 'maxkb':
          history = await maxkbService.getConversationHistory(conversationId, userId);
          break;
        case 'dify': {
          const config = getConnectorConfig(assistantId, userId);
          const connector = createDifyConnector(config);
          history = await connector.getConversationHistory(conversationId, userId);
          break;
        }
        case 'ragflow': {
          const config = getConnectorConfig(assistantId, userId);
          const connector = createRagflowConnector(config);
          history = await connector.getConversationHistory(conversationId, userId);
          break;
        }
        case 'sqlbot': {
          const config = getConnectorConfig(assistantId, userId);
          const connector = createSqlbotConnector(config);
          history = await connector.getConversationHistory(conversationId, userId);
          break;
        }
        default:
          return res.status(400).json({ error: '不支持的助手类型' });
      }

      res.json(history);
    } catch (error) {
      console.error('获取会话历史错误:', error);
      res.status(500).json({ error: '获取会话历史错误' });
    }
  }

  async listConversations(req: Request, res: Response) {
    try {
      const { assistantId } = req.params;
      const userId = (req as any).user?.id || 'anonymous';

      const assistantType = assistantId.split(':')[0];
      let conversations;

      switch (assistantType) {
        case 'maxkb':
          conversations = await maxkbService.listConversations({ page: 1, page_size: 20 });
          break;
        case 'dify': {
          const config = getConnectorConfig(assistantId, userId);
          const connector = createDifyConnector(config);
          conversations = await connector.listConversations({ userId, limit: 20 });
          break;
        }
        case 'ragflow': {
          const config = getConnectorConfig(assistantId, userId);
          const connector = createRagflowConnector(config);
          conversations = await connector.listConversations({ userId, limit: 20 });
          break;
        }
        case 'sqlbot': {
          const config = getConnectorConfig(assistantId, userId);
          const connector = createSqlbotConnector(config);
          conversations = await connector.listConversations({ userId, limit: 20 });
          break;
        }
        default:
          return res.status(400).json({ error: '不支持的助手类型' });
      }

      res.json(conversations);
    } catch (error) {
      console.error('列出会话错误:', error);
      res.status(500).json({ error: '列出会话错误' });
    }
  }

  async deleteConversation(req: Request, res: Response) {
    try {
      const { conversationId, assistantId } = req.params;
      const userId = (req as any).user?.id || 'anonymous';

      const assistantType = assistantId.split(':')[0];
      let result;

      switch (assistantType) {
        case 'maxkb':
          result = await maxkbService.deleteConversation(conversationId, userId);
          break;
        case 'dify': {
          const config = getConnectorConfig(assistantId, userId);
          const connector = createDifyConnector(config);
          result = await connector.deleteConversation(conversationId, userId);
          break;
        }
        case 'ragflow': {
          const config = getConnectorConfig(assistantId, userId);
          const connector = createRagflowConnector(config);
          result = await connector.deleteConversation(conversationId, userId);
          break;
        }
        case 'sqlbot': {
          const config = getConnectorConfig(assistantId, userId);
          const connector = createSqlbotConnector(config);
          result = await connector.deleteConversation(conversationId, userId);
          break;
        }
        default:
          return res.status(400).json({ error: '不支持的助手类型' });
      }

      res.json(result);
    } catch (error) {
      console.error('删除会话错误:', error);
      res.status(500).json({ error: '删除会话错误' });
    }
  }

  async sendMessage(req: Request, res: Response) {
    return this.handleChatRequest(req, res);
  }

  async listMessages(req: Request, res: Response) {
    try {
      const { conversationId } = req.query;
      const assistantId = (req as any).assistantId || 'maxkb:default';
      const userId = (req as any).user?.id || 'anonymous';

      if (!conversationId || typeof conversationId !== 'string') {
        return res.status(400).json({ error: '缺少 conversationId 参数' });
      }

      const messages = await this.getConversationHistory({ params: { conversationId, assistantId } } as Request, res);
      res.json(messages);
    } catch (error) {
      console.error('获取消息列表错误:', error);
      res.status(500).json({ error: '获取消息列表错误' });
    }
  }

  async updateConversation(req: Request, res: Response) {
    try {
      const { conversationId } = req.body;
      const { title } = req.body;

      if (!conversationId) {
        return res.status(400).json({ error: '缺少 conversationId 参数' });
      }

      res.json({ success: true, message: '会话更新成功' });
    } catch (error) {
      console.error('更新会话错误:', error);
      res.status(500).json({ error: '更新会话错误' });
    }
  }
}

const chatController = new ChatController();

export const listConversations = (req: Request, res: Response) => chatController.listConversations(req, res);
export const listMessages = (req: Request, res: Response) => chatController.listMessages(req, res);
export const sendMessage = (req: Request, res: Response) => chatController.sendMessage(req, res);
export const updateConversation = (req: Request, res: Response) => chatController.updateConversation(req, res);

export default new ChatController();
