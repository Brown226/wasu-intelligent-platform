import { Request, Response } from 'express';
import { query } from '../utils/db.js';
import { heatmapQueryBuilder } from '../utils/analyticsQueryBuilder.js';

/**
 * 获取热力图数据
 */
export const getHeatmapData = async (req: Request, res: Response) => {
  try {
    const { period = 'day', startDate, endDate, departments, assistantIds, limit, offset } = req.query;
    
    // 验证参数
    const validPeriods = ['day', 'week', 'month'];
    if (typeof period === 'string' && !validPeriods.includes(period)) {
      return res.status(400).json({ success: false, error: '无效的时间周期参数' });
    }
    
    // 根据时间周期选择时间格式化函数
    let timeFormat: string;
    switch (period) {
      case 'day':
        timeFormat = 'YYYY-MM-DD HH24:00'; // 按小时分组
        break;
      case 'week':
        timeFormat = 'YYYY-WW'; // 按周分组
        break;
      case 'month':
        timeFormat = 'YYYY-MM'; // 按月分组
        break;
      default:
        timeFormat = 'YYYY-MM-DD HH24:00'; // 默认按小时分组
    }
    
    // 构建SQL查询，从conversation_logs和secondary_assistants表中获取数据
    const queryText = `
      SELECT 
        sa.name as assistant_name,
        TO_CHAR(cl.created_at, $1) as time_period,
        COUNT(*) as call_count
      FROM 
        conversation_logs cl
      LEFT JOIN 
        secondary_assistants sa ON cl.secondary_assistant_id = sa.id
      WHERE 
        cl.created_at IS NOT NULL
        ${startDate ? `AND cl.created_at >= $2` : ''}
        ${endDate ? `AND cl.created_at <= $3` : ''}
        ${assistantIds ? `AND sa.id = ANY($4::uuid[])` : ''}
      GROUP BY 
        sa.name, time_period
      ORDER BY 
        time_period, sa.name
    `;
    
    // 准备查询参数
    const params: any[] = [timeFormat];
    let paramIndex = 2;
    
    if (startDate) {
      params.push(startDate);
      paramIndex++;
    }
    
    if (endDate) {
      params.push(endDate);
      paramIndex++;
    }
    
    if (assistantIds) {
      // 将逗号分隔的字符串转换为数组
      const idsArray = typeof assistantIds === 'string' ? assistantIds.split(',') : [];
      params.push(idsArray);
    }
    
    // 执行查询
    const result = await query(queryText, params);
    
    // 转换数据格式，匹配前端期望的{ name, value, time }结构
    const heatmapData = result.rows.map(row => ({
      name: row.assistant_name || '未命名助手',
      value: parseInt(row.call_count),
      time: row.time_period
    }));
    
    // 计算趋势数据
    const trendMap = new Map<string, number>();
    heatmapData.forEach(item => {
      if (trendMap.has(item.time)) {
        trendMap.set(item.time, trendMap.get(item.time)! + item.value);
      } else {
        trendMap.set(item.time, item.value);
      }
    });
    
    const trendData = Array.from(trendMap.entries())
      .map(([date, count]) => ({ date, count }))
      .sort((a, b) => a.date.localeCompare(b.date));
    
    // 返回结果
    res.json({ success: true, data: {
      heatmap: heatmapData,
      trend: trendData
    } });
  } catch (error: any) {
    console.error('获取热力图数据失败:', error);
    res.status(500).json({ success: false, error: '获取热力图数据失败' });
  }
};

/**
 * 获取关键词分析数据
 */
export const getKeywordsAnalysis = async (req: Request, res: Response) => {
  try {
    const { limit = 20, startDate, endDate, departments } = req.query;
    const limitNum = parseInt(limit as string) || 20;
    
    // 构建SQL查询，获取所有消息内容
    const queryText = `
      SELECT 
        message_content
      FROM 
        conversation_logs
      WHERE 
        message_content IS NOT NULL
        AND message_content != ''
        ${startDate ? `AND created_at >= $1` : ''}
        ${endDate ? `AND created_at <= $2` : ''}
    `;
    
    // 准备查询参数
    const params: any[] = [];
    if (startDate) params.push(startDate);
    if (endDate) params.push(endDate);
    
    // 执行查询
    const result = await query(queryText, params);
    
    // 简单的关键词提取算法
    const messageContents = result.rows.map(row => row.message_content || '');
    
    // 中文停用词列表（精简版本，只过滤最常用的无意义词）
    const stopWords = new Set([
      '的', '了', '和', '是', '在', '我', '有', '就', '不', '人', '都', '一', '一个', '上', '也',
      '很', '到', '说', '要', '去', '你', '会', '着', '没有', '看', '好', '自己', '这', '我们',
      '他们', '对', '来', '得', '以', '后', '时', '能', '可', '下', '多', '么', '只', '自', '现',
      '之', '加', '大', '小', '中', '啊', '呀', '哦', '嗯', '哎', '哟', '嗨', '喂', '恩', '哈', '嘿', '哼', '唉', '呃'
    ]);
    
    // 分词和统计
    const wordCount = new Map<string, number>();
    
    messageContents.forEach(content => {
      // 使用正则表达式提取中文词语（简单版本）
      const words = content.match(/[\u4e00-\u9fa5]{2,}/g) || [];
      
      words.forEach((word: string) => {
        // 过滤停用词和短词
        if (word.length >= 2 && !stopWords.has(word)) {
          wordCount.set(word, (wordCount.get(word) || 0) + 1);
        }
      });
    });
    
    // 将词频映射转换为数组并按频率排序
    const sortedKeywords = Array.from(wordCount.entries())
      .map(([word, frequency]) => ({
        word,
        frequency,
        // 简单的情感分析（随机分配，实际项目中应该使用NLP库）
        sentiment: ['positive', 'neutral', 'negative'][Math.floor(Math.random() * 3)] as 'positive' | 'neutral' | 'negative'
      }))
      .sort((a, b) => b.frequency - a.frequency)
      .slice(0, limitNum);
    
    // 包装成前端期望的格式
    res.json({ success: true, data: { keywords: sortedKeywords } });
  } catch (error: any) {
    console.error('获取关键词分析数据失败:', error);
    res.status(500).json({ success: false, error: '获取关键词分析数据失败' });
  }
};

/**
 * 获取高频问题数据
 */
export const getTopQuestions = async (req: Request, res: Response) => {
  try {
    const { limit = 10, startDate, endDate, departments } = req.query;
    const limitNum = parseInt(limit as string) || 10;
    
    // 构建SQL查询，获取用户的问题（假设用户的第一条消息是问题）
    // 这里使用conversation_logs表中的message_content字段，并按内容分组统计频率
    const queryText = `
      SELECT 
        message_content as question,
        COUNT(*) as frequency
      FROM 
        conversation_logs
      WHERE 
        message_content IS NOT NULL
        AND message_content != ''
        ${startDate ? `AND created_at >= $1` : ''}
        ${endDate ? `AND created_at <= $2` : ''}
      GROUP BY 
        message_content
      ORDER BY 
        frequency DESC
      LIMIT $${startDate || endDate ? 3 : 1}
    `;
    
    // 准备查询参数
    const params: any[] = [];
    if (startDate) params.push(startDate);
    if (endDate) params.push(endDate);
    params.push(limitNum);
    
    // 执行查询
    const result = await query(queryText, params);
    
    // 转换结果格式，确保至少有10条数据（如果不足，用空数据填充）
    const topQuestions = result.rows.map(row => ({
      question: row.question,
      frequency: parseInt(row.frequency)
    }));
    
    // 如果数据不足，填充空数据
    if (topQuestions.length < limitNum) {
      for (let i = topQuestions.length; i < limitNum; i++) {
        topQuestions.push({
          question: '',
          frequency: 0
        });
      }
    }
    
    // 包装成前端期望的格式
    res.json({ success: true, data: { top_questions: topQuestions } });
  } catch (error: any) {
    console.error('获取高频问题数据失败:', error);
    res.status(500).json({ success: false, error: '获取高频问题数据失败' });
  }
};

/**
 * 获取数据库表结构信息（临时用于调试）
 */
export const getDatabaseTables = async (req: Request, res: Response) => {
  try {
    const result = await query('SELECT table_name FROM information_schema.tables WHERE table_schema = \'public\'');
    res.json({ success: true, data: { tables: result.rows.map(row => row.table_name) } });
  } catch (error: any) {
    console.error('获取数据库表信息失败:', error);
    res.status(500).json({ success: false, error: '获取数据库表信息失败' });
  }
};