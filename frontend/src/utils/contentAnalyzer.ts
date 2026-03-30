export type RecommendedFormat = 'word' | 'excel' | 'ppt' | null;

/**
 * 分析Markdown内容，智能推荐最适合的转换格式
 * @param markdownContent Markdown内容
 * @returns 推荐的转换格式
 */
export const analyzeContentFormat = (markdownContent: string): RecommendedFormat => {
  if (!markdownContent) return null;

  // 计算内容特征
  const features = {
    hasTables: countTables(markdownContent) > 0,
    tableCount: countTables(markdownContent),
    totalLines: markdownContent.split('\n').length,
    hasMultipleHeaders: countHeaderLevels(markdownContent) > 2,
    hasLists: countLists(markdownContent) > 0,
    listCount: countLists(markdownContent),
    hasCodeBlocks: countCodeBlocks(markdownContent) > 0,
    hasImages: countImages(markdownContent) > 0
  };

  // 计算表格占比
  const tableLineRatio = features.tableCount / features.totalLines;

  // 智能推荐逻辑
  if (features.hasTables && tableLineRatio > 0.3) {
    // 表格占比超过30%，推荐Excel
    return 'excel';
  } else if (features.hasMultipleHeaders && features.listCount > 5) {
    // 有多个标题层级和大量列表，推荐PPT
    return 'ppt';
  } else {
    // 其他情况，推荐Word
    return 'word';
  }
};

/**
 * 计算Markdown中的表格数量
 */
const countTables = (content: string): number => {
  const lines = content.split('\n');
  let tableCount = 0;
  let inTable = false;

  for (const line of lines) {
    const trimmedLine = line.trim();
    
    // 检测表格分隔线
    if (trimmedLine.startsWith('|') && /^[|:-]+$/.test(trimmedLine.replace(/\s+/g, ''))) {
      if (!inTable) {
        tableCount++;
        inTable = true;
      }
    } else if (inTable && !trimmedLine.startsWith('|')) {
      // 表格结束
      inTable = false;
    }
  }

  return tableCount;
};

/**
 * 计算Markdown中的标题层级数量
 */
const countHeaderLevels = (content: string): number => {
  const headerRegex = /^(#{1,6})\s+/gm;
  const matches = content.match(headerRegex);
  
  if (!matches) return 0;
  
  const uniqueLevels = new Set(matches.map(match => match.match(/#+/g)?.[0]?.length || 0));
  return uniqueLevels.size;
};

/**
 * 计算Markdown中的列表数量
 */
const countLists = (content: string): number => {
  const listRegex = /^(\s*)([-*+]|\d+\.)\s+/gm;
  const matches = content.match(listRegex);
  return matches ? matches.length : 0;
};

/**
 * 计算Markdown中的代码块数量
 */
const countCodeBlocks = (content: string): number => {
  const codeBlockRegex = /```[\s\S]*?```/gm;
  const matches = content.match(codeBlockRegex);
  return matches ? matches.length : 0;
};

/**
 * 计算Markdown中的图片数量
 */
const countImages = (content: string): number => {
  const imageRegex = /!\[.*?\]\(.*?\)/gm;
  const matches = content.match(imageRegex);
  return matches ? matches.length : 0;
};
