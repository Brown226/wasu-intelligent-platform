import axios from 'axios';
import { ChatRequest, ChatResponse, Connector, ConnectorParams, Conversation, ConversationListRequest, ListConversationsParams, ListMessagesParams, StandardConversation, StandardMessage } from './types';

class MaxKBService {
  private apiKey: string;
  private baseUrl: string;

  constructor() {
    this.apiKey = process.env.MAXKB_API_KEY || '';
    this.baseUrl = process.env.MAXKB_BASE_URL || 'http://localhost:8080';
  }

  async chat(request: ChatRequest) {
    try {
      const response = await axios.post(
        `${this.baseUrl}/api/v1/chat/completions`,
        {
          message: request.message,
          assistant_id: request.assistantId,
          conversation_id: request.conversationId,
          user_id: request.userId,
          files: request.files,
          context: request.context
        },
        {
          headers: {
            Authorization: `Bearer ${this.apiKey}`,
            'Content-Type': 'application/json'
          },
          responseType: 'stream'
        }
      );

      return {
        stream: response.data
      };
    } catch (error) {
      console.error('MaxKB chat error:', error);
      throw error;
    }
  }

  async getConversationHistory(conversationId: string, userId: string): Promise<any> {
    try {
      const response = axios.get(
        `${this.baseUrl}/api/v1/conversations/${conversationId}`,
        {
          headers: {
            Authorization: `Bearer ${this.apiKey}`
          },
          params: {
            user_id: userId
          }
        }
      );

      return response;
    } catch (error) {
      console.error('MaxKB get conversation history error:', error);
      throw error;
    }
  }

  async listConversations(request: ConversationListRequest): Promise<Conversation[]> {
    try {
      return [];
    } catch (error) {
      console.error('MaxKB list conversations error:', error);
      throw error;
    }
  }

  async deleteConversation(conversationId: string, userId: string): Promise<any> {
    try {
      const response = await axios.delete(
        `${this.baseUrl}/api/v1/conversations/${conversationId}`,
        {
          headers: {
            Authorization: `Bearer ${this.apiKey}`
          },
          params: {
            user_id: userId
          }
        }
      );

      return response.data;
    } catch (error) {
      console.error('MaxKB delete conversation error:', error);
      throw error;
    }
  }
}

const maxKBService = new MaxKBService();

export const createMaxkbConnector = (cfg: ConnectorParams): Connector => {
  const headers = { Authorization: `Bearer ${cfg.apiKey}` };
  const base = String(cfg.baseUrl || '').replace(/\/+$/, '');

  return {
    async chat(params: any): Promise<any> {
      return maxKBService.chat({
        message: params.message,
        assistantId: params.assistantId,
        conversationId: params.conversationId,
        userId: cfg.userIdentifier || params.userId,
        files: params.files,
        context: params.context
      });
    },

    async getConversationHistory(conversationId: string, userId: string): Promise<StandardMessage[]> {
      try {
        const result = await maxKBService.getConversationHistory(conversationId, userId);
        return [];
      } catch (error) {
        console.error('MaxKB get conversation history error:', error);
        return [];
      }
    },

    async listConversations(params: ListConversationsParams): Promise<StandardConversation[]> {
      return [];
    },

    async deleteConversation(conversationId: string, userId: string): Promise<{ success: boolean }> {
      try {
        await maxKBService.deleteConversation(conversationId, userId);
        return { success: true };
      } catch (error) {
        console.error('MaxKB delete conversation error:', error);
        return { success: false };
      }
    },

    async listMessages(params: ListMessagesParams): Promise<StandardMessage[]> {
      return [];
    }
  };
};

export default new MaxKBService();