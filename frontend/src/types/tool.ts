/**
 * @file tool.ts
 * @description 工具管理类型定义
 */

export interface Tool {
  id: string;
  name: string;
  description?: string;
  type: string;
  config: Record<string, any>;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface ToolUsageLog {
  id: string;
  tool_id: string;
  tool_name: string;
  user_id: string;
  username: string;
  status: 'success' | 'failed';
  error_message?: string;
  created_at: string;
}

export interface ToolLogResponse {
  success: boolean;
  data: {
    logs: ToolUsageLog[];
    pagination: {
      page: number;
      limit: number;
      total: number;
      pages: number;
    };
  };
  error?: string;
  message?: string;
}
