/**
 * @file analytics.ts
 * @description 数据分析类型定义
 */

export interface HeatmapData {
  date: string;
  hour: number;
  count: number;
  user_count: number;
}

export interface KeywordAnalysis {
  keyword: string;
  frequency: number;
  trend: 'up' | 'down' | 'stable';
}

export interface TopQuestion {
  question: string;
  count: number;
  avg_response_time: number;
}

export interface DatabaseTable {
  name: string;
  row_count: number;
  size: string;
  last_updated: string;
}

export interface HeatmapResponse {
  success: boolean;
  data: HeatmapData[];
}

export interface KeywordsResponse {
  success: boolean;
  data: KeywordAnalysis[];
}

export interface TopQuestionsResponse {
  success: boolean;
  data: TopQuestion[];
}

export interface DatabaseTablesResponse {
  success: boolean;
  data: DatabaseTable[];
}
