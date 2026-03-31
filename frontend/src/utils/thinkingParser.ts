/**
 * @file thinkingParser.ts
 * @description AI 回复解析工具 - 直接返回原始内容，不进行思考内容提取
 */

/**
 * 解析 AI 回复内容
 * 注意：此版本直接返回原始内容，不提取思考内容
 */
export const parseThinkingContent = (content: string): { thinking: null; content: string } => {
  return {
    thinking: null,
    content: content
  };
};

/**
 * 将思考内容转换为 ThinkingStep 格式（保留接口但不返回思考内容）
 */
export const convertToThinkingSteps = (_thinkingContent: string) => {
  return [];
};
