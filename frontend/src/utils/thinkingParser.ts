/**
 * @file thinkingParser.ts
 * @description 解析AI回复中的思考内容
 * 
 * @purpose 自动识别AI回复中的思考过程，将其分离为思考内容和最终回复
 * 
 * @functions
 * - parseThinkingContent: 解析AI回复，分离思考内容和最终回复
 * 
 * @usage
 * ```typescript
 * import { parseThinkingContent } from './thinkingParser';
 * 
 * const aiResponse = `用户发来问候语。问候语属于基础社交互动场景...
 * 
 * 你好！很高兴见到你！有什么我可以帮助你的吗？😊`;
 * 
 * const { thinking, content } = parseThinkingContent(aiResponse);
 * ```
 */

/**
 * 解析AI回复中的思考内容
 * @param content AI回复的完整内容
 * @returns 包含思考内容和最终回复的对象
 */
export const parseThinkingContent = (content: string) => {
  // 优先检查是否包含<think>标签
  const thinkStartTag = '<think>';
  const thinkEndTag = '</think>';
  
  const startIndex = content.indexOf(thinkStartTag);
  const endIndex = content.indexOf(thinkEndTag, startIndex + thinkStartTag.length);
  
  if (startIndex !== -1 && endIndex !== -1) {
    // 提取<think>标签内的内容作为思考内容
    const thinkingText = content.substring(startIndex + thinkStartTag.length, endIndex).trim();
    
    // 提取<think>标签外的内容作为最终回复
    const beforeThink = content.substring(0, startIndex).trim();
    const afterThink = content.substring(endIndex + thinkEndTag.length).trim();
    const finalContent = (beforeThink + (beforeThink && afterThink ? '\n' : '') + afterThink).trim();
    
    // 只有当思考内容足够长时，才视为有效的思考内容
    if (thinkingText.length > 10) {
      return {
        thinking: {
          id: `thinking-${Date.now()}`,
          title: 'AI思考',
          content: thinkingText,
          duration: 0 // 暂时不计算时长
        },
        content: finalContent
      };
    }
  }
  
  // 次优检查是否包含<details>标签
  const detailsStartTag = '<details';
  const detailsEndTag = '</details>';
  
  const detailsStartIndex = content.indexOf(detailsStartTag);
  const detailsEndIndex = content.indexOf(detailsEndTag, detailsStartIndex + detailsStartTag.length);
  
  if (detailsStartIndex !== -1 && detailsEndIndex !== -1) {
    // 提取<details>标签内的内容作为思考内容
    const detailsContent = content.substring(detailsStartIndex, detailsEndIndex + detailsEndTag.length).trim();
    
    // 进一步提取<details>标签内的文本内容（去除HTML标签）
    const thinkingText = detailsContent
      .replace(/<details[^>]*>/g, '')
      .replace(/<\/details>/g, '')
      .replace(/<summary[^>]*>/g, '')
      .replace(/<\/summary>/g, '')
      .trim();
    
    // 提取<details>标签外的内容作为最终回复
    const beforeDetails = content.substring(0, detailsStartIndex).trim();
    const afterDetails = content.substring(detailsEndIndex + detailsEndTag.length).trim();
    const finalContent = (beforeDetails + (beforeDetails && afterDetails ? '\n' : '') + afterDetails).trim();
    
    // 只有当思考内容足够长时，才视为有效的思考内容
    if (thinkingText.length > 10) {
      return {
        thinking: {
          id: `thinking-${Date.now()}`,
          title: 'AI思考',
          content: thinkingText,
          duration: 0 // 暂时不计算时长
        },
        content: finalContent
      };
    }
  }
  
  // 后备方案：通过空行识别思考内容
  // 思考内容模式：通常是一段描述思考过程的文本，然后是空行，然后是最终回复
  // 例如：
  // "用户发来问候语。问候语属于基础社交互动场景...
  // 
  // 你好！很高兴见到你！有什么我可以帮助你的吗？😊"
  
  const lines = content.split('\n');
  let thinkingEndIndex = -1;
  
  // 寻找空行，空行前的内容视为思考内容
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    
    // 检查是否有连续两个空行，或者一个空行后是正式回复
    if (line === '') {
      // 检查下一行是否是正式回复（通常以中文开头或有明确的回复格式）
      const nextLine = i + 1 < lines.length ? lines[i + 1].trim() : '';
      
      if (nextLine && (nextLine.startsWith('用户') || nextLine.match(/^[\u4e00-\u9fa5]/))) {
        thinkingEndIndex = i;
        break;
      }
    }
  }
  
  if (thinkingEndIndex === -1) {
    // 没有找到明确的思考内容分隔
    return { thinking: null, content };
  }
  
  // 提取思考内容（空行前的所有内容）
  const thinkingLines = lines.slice(0, thinkingEndIndex);
  const thinkingText = thinkingLines.join('\n').trim();
  
  // 提取最终回复（空行后的所有内容）
  const contentLines = lines.slice(thinkingEndIndex + 1);
  const finalContent = contentLines.join('\n').trim();
  
  // 只有当思考内容足够长且不是简单的短语时，才视为有效的思考内容
  if (thinkingText.length > 50) {
    return {
      thinking: {
        id: `thinking-${Date.now()}`,
        title: 'AI思考',
        content: thinkingText,
        duration: 0 // 暂时不计算时长
      },
      content: finalContent
    };
  }
  
  return { thinking: null, content };
};

/**
 * 将思考内容转换为ThinkingStep格式
 * @param thinkingContent 思考内容文本
 * @returns ThinkingStep数组
 */
export const convertToThinkingSteps = (thinkingContent: string) => {
  // 简单处理，将整个思考内容作为一个步骤
  return [
    {
      id: `thinking-${Date.now()}`,
      title: 'AI思考',
      content: thinkingContent,
      duration: 0
    }
  ];
};
