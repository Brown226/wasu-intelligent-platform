import { Readable } from 'stream'
import {
  ChatRequest,
  ChatResponse,
  Connector,
  ConnectorParams,
  ListConversationsParams,
  ListMessagesParams,
  StandardConversation,
  StandardMessage
} from './types.js'

// UUID正则表达式
const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

/**
 * MaxKB平台连接器工厂函数
 * 创建一个符合MaxKB官方API文档规范的连接器实例
 * 
 * @param cfg 连接器配置参数
 * @returns Connector接口实现
 */
export const createMaxkbConnector = (cfg: ConnectorParams): Connector => {
  // 标准化基础URL
  let baseUrl = (cfg.baseUrl || '').trim()
  if (!baseUrl.startsWith('http://') && !baseUrl.startsWith('https://')) {
    baseUrl = `http://${baseUrl}`
  }

  // 从baseUrl中提取API基础路径和应用ID
  const segments = baseUrl.split('/')
  const applicationId = segments[segments.length - 1]
  const apiBase = segments.slice(0, segments.length - 1).join('/')

  console.log('MaxKB配置信息:', {
    baseUrl,
    apiBase,
    applicationId
  })

  // 构建认证头部
  const headers: Record<string, string> = cfg.apiKey 
    ? { 
        'Authorization': `Bearer ${cfg.apiKey}`,
        'Content-Type': 'application/json'
      }
    : { 'Content-Type': 'application/json' }

  /**
   * 获取chat_id
   * 
   * @returns Promise<string> chat_id
   */
  const getChatId = async (): Promise<string> => {
    const chatOpenUrl = `${apiBase}/open`
    
    console.log('获取chat_id URL:', chatOpenUrl)
    
    const response = await fetch(chatOpenUrl, {
      method: 'GET',
      headers,
      signal: AbortSignal.timeout(10000)
    })
    
    if (!response.ok) {
      const errorText = await response.text()
      throw new Error(`获取chat_id失败: ${response.status} - ${errorText}`)
    }
    
    const data = await response.json() as { data: string }
    return data.data
  }

  /**
   * 发送聊天消息
   * 
   * @param chatId 会话ID
   * @param payload 消息内容
   * @returns Promise<Response> 响应对象
   */
  const sendChatMessage = async (chatId: string, payload: any): Promise<Response> => {
    const chatMessageUrl = `${apiBase}/chat_message/${chatId}`
    
    console.log('发送消息URL:', chatMessageUrl)
    console.log('发送消息请求体:', payload)
    
    const response = await fetch(chatMessageUrl, {
      method: 'POST',
      headers,
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(30000)
    })
    
    if (!response.ok) {
      const errorText = await response.text()
      throw new Error(`发送消息失败: ${response.status} - ${errorText}`)
    }
    
    return response
  }

  /**
   * 处理流式响应
   * 
   * @param response 原始响应
   * @param chatId 会话ID
   * @returns ChatResponse 聊天响应
   */
  const handleStreamResponse = (response: Response, chatId: string): ChatResponse => {
    if (!response.body) {
      throw new Error('MaxKB响应没有body')
    }

    const webStream = response.body as ReadableStream<Uint8Array>
    const nodeStream = Readable.fromWeb(webStream)
    const transformedStream = new Readable({ read() {} })

    let buffer = ''

    nodeStream.on('data', (chunk: Buffer) => {
      try {
        const chunkStr = chunk.toString('utf-8')
        buffer += chunkStr
        
        // 处理SSE格式的数据
        const lines = buffer.split('\n')
        
        // 保留最后不完整的行
        buffer = lines.pop() || ''
        
        for (const line of lines) {
          const trimmedLine = line.trim()
          
          // 跳过空行和注释行
          if (!trimmedLine || trimmedLine.startsWith(':')) {
            continue
          }
          
          // 检查是否以data: 开头（SSE格式）
          if (trimmedLine.startsWith('data: ')) {
            // 提取JSON部分
            const jsonPart = trimmedLine.slice(6).trim()
            
            // 如果不是空JSON（可能是结束信号）
            if (jsonPart && jsonPart !== '[DONE]') {
              try {
                const data = JSON.parse(jsonPart)
                if (data.content) {
                  // 返回SSE格式的数据，以符合前端期望
                  transformedStream.push(`data: ${JSON.stringify({ content: data.content })}\n\n`)
                }
              } catch (parseError) {
                // 忽略解析错误
              }
            }
          }
        }
      } catch (error) {
        console.error('流处理错误:', error)
      }
    })

    nodeStream.on('end', () => {
      transformedStream.push(`data: ${JSON.stringify({ done: true })}\n\n`)
      transformedStream.push(null)
    })

    nodeStream.on('error', (error: Error) => {
      console.error('流错误:', error)
      transformedStream.emit('error', error)
    })

    return {
      stream: transformedStream as unknown as NodeJS.ReadableStream,
      conversationId: chatId
    }
  }

  /**
   * 处理非流式响应
   * 
   * @param response 原始响应
   * @param chatId 会话ID
   * @returns Promise<ChatResponse> 聊天响应
   */
  const handleNonStreamResponse = async (response: Response, chatId: string): Promise<ChatResponse> => {
    const data = await response.json() as { data?: { content?: string } }
    
    // 创建可读流返回非流式响应
    const responseStream = new Readable({ read() {} })
    // 返回SSE格式的数据，以符合前端期望
    responseStream.push(`data: ${JSON.stringify({ content: data.data?.content || '' })}\n\n`)
    responseStream.push(`data: ${JSON.stringify({ done: true })}\n\n`)
    responseStream.push(null)
    
    return {
      stream: responseStream as unknown as NodeJS.ReadableStream,
      conversationId: chatId
    }
  }

  return {
    /**
     * 聊天接口实现
     * 
     * @param params 聊天请求参数
     * @returns Promise<ChatResponse> 聊天响应
     */
    async chat(params: ChatRequest): Promise<ChatResponse> {
      try {
        console.log('应用ID:', applicationId)
        console.log('API基础路径:', apiBase)
        
        // 获取或使用提供的会话ID
        const providedConversationId = params.conversationId || params.context?.conversation_id;
        let chatId = providedConversationId && UUID_REGEX.test(providedConversationId)
          ? providedConversationId
          : await getChatId()
        
        console.log('使用的会话ID:', chatId, '提供的会话ID:', providedConversationId)
        
        // 构建请求体
        const payload: any = {
          message: params.message,
          stream: params.context?.stream ?? true,
          re_chat: params.context?.re_chat ?? true
        }
        
        // 只有当conversationId存在且有效时才添加chat_record_id字段
        if (providedConversationId && UUID_REGEX.test(providedConversationId)) {
          payload.chat_record_id = providedConversationId
          console.log('使用提供的聊天记录ID:', providedConversationId)
        }
        
        // 发送消息，处理对话不存在的情况
        let response;
        let attempt = 0;
        const maxAttempts = 2;
        
        while (attempt < maxAttempts) {
          try {
            attempt++;
            response = await sendChatMessage(chatId, payload)
            console.log('发送消息成功')
            break;
          } catch (error: any) {
            console.error(`第${attempt}次发送消息失败:`, error.message)
            // 检查是否是对话不存在的错误
            if ((error.message.includes('对话不存在') || error.message.includes('conversation does not exist') || error.message.includes('500')) && attempt < maxAttempts) {
              console.log('检测到对话不存在或服务器错误，重新获取chatId并重试')
              // 重新获取chatId
              chatId = await getChatId()
              console.log('重新获取的chatId:', chatId)
              // 不使用原来的conversationId
              delete payload.chat_record_id;
            } else {
              // 其他错误或重试次数已用完，直接抛出
              throw error;
            }
          }
        }
        
        // 根据请求类型处理响应
        if (payload.stream) {
          return handleStreamResponse(response!, chatId)
        } else {
          return await handleNonStreamResponse(response!, chatId)
        }
      } catch (error: any) {
        console.error('MaxKB聊天错误:', error.message)
        throw new Error(`MaxKB聊天失败: ${error.message}`)
      }
    },

    /**
     * 获取会话历史记录
     * 
     * @param conversationId 会话ID
     * @param userId 用户ID
     * @returns Promise<StandardMessage[]> 消息列表
     */
    async getConversationHistory(conversationId: string, userId: string): Promise<StandardMessage[]> {
      try {
        console.log('获取MaxKB会话历史记录:', { conversationId, userId })
        
        // MaxKB API获取对话历史 - 添加userId参数以进行用户隔离
        const response = await fetch(`${apiBase}/api/chat/historical_conversation?application_id=${applicationId}&chat_id=${conversationId}&chat_user_id=${userId}`, {
          method: 'GET',
          headers
        })
        
        if (!response.ok) {
          console.error('获取MaxKB会话历史失败:', response.status, response.statusText)
          return []
        }
        
        const data: any = await response.json()
        console.log('MaxKB会话历史响应:', data)
        
        // 转换为标准消息格式
        if (data.data && Array.isArray(data.data)) {
          return data.data.map((item: any) => ({
            id: item.id || '',
            content: item.content || '',
            role: item.chat_type === '0' ? 'user' : 'assistant',
            createdAt: new Date(item.create_time).toISOString(),
            status: 'sent',
            attachments: []
          }))
        }
        
        return []
      } catch (error: any) {
        console.error('获取MaxKB会话历史错误:', error.message)
        return []
      }
    },
    
    /**
     * 列出会话
     * 
     * @param params 列出会话参数
     * @returns Promise<StandardConversation[]> 会话列表
     */
    async listConversations(params: ListConversationsParams): Promise<StandardConversation[]> {
      try {
        console.log('获取MaxKB会话列表:', { userId: params.userId, assistantId: params.assistantId })
        
        // MaxKB API获取对话列表
        const response = await fetch(`${apiBase}/api/chat/historical-conversation?application_id=${applicationId}&chat_user_id=${params.userId}`, {
          method: 'GET',
          headers
        })
        
        if (!response.ok) {
          console.error('获取MaxKB会话列表失败:', response.status, response.statusText)
          return []
        }
        
        const data: any = await response.json()
        console.log('MaxKB会话列表响应:', data)
        
        // 转换为标准会话格式
        if (data.data && Array.isArray(data.data)) {
          return data.data.map((item: any) => ({
            id: item.id || '',
            title: item.name || '新对话',
            messageCount: item.paragraph_count || 0,
            createdAt: new Date(item.create_time),
            updatedAt: new Date(item.update_time || item.create_time),
            lastMessage: item.abstract || ''
          }))
        }
        
        return []
      } catch (error: any) {
        console.error('获取MaxKB会话列表错误:', error.message)
        return []
      }
    },

    /**
     * 删除会话
     * MaxKB不直接提供此API
     * 
     * @param conversationId 会话ID
     * @param userId 用户ID
     * @returns Promise<{ success: boolean }> 删除结果
     */
    async deleteConversation(conversationId: string, userId: string): Promise<{ success: boolean }> {
      console.warn('MaxKB不提供原生的deleteConversation API，返回success=true')
      return { success: true }
    },

    /**
     * 列出消息
     * MaxKB不直接提供此API
     * 
     * @param params 列出消息参数
     * @returns Promise<StandardMessage[]> 消息列表
     */
    async listMessages(params: ListMessagesParams): Promise<StandardMessage[]> {
      console.warn('MaxKB不提供原生的listMessages API，返回空数组')
      return []
    }
  }
}