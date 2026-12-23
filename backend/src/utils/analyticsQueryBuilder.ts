import { AnalyticsFilters } from '../interfaces/analyticsFilters.js';

/**
 * 构建热力图数据查询
 * @param filters 查询过滤器
 * @returns 包含SQL查询和参数的对象
 */
export const heatmapQueryBuilder = (filters: AnalyticsFilters) => {
  const { period = 'day', startDate, endDate, departments, assistantIds, limit, offset } = filters;
  
  // 构建基础查询
  let sql = `
    SELECT 
      sa.name as name,
      COUNT(*) as value,
      ${getPeriodFormat(period)} as time
    FROM 
      chat_logs cl
    JOIN 
      secondary_assistants sa ON cl.assistant_id = sa.id
    WHERE 
      1=1
  `;
  
  const values: any[] = [];
  let paramIndex = 1;
  
  // 添加时间范围条件
  if (startDate && endDate) {
    sql += ` AND cl.created_at BETWEEN $${paramIndex} AND $${paramIndex + 1}`;
    values.push(startDate, endDate);
    paramIndex += 2;
  } else if (startDate) {
    sql += ` AND cl.created_at >= $${paramIndex}`;
    values.push(startDate);
    paramIndex++;
  } else if (endDate) {
    sql += ` AND cl.created_at <= $${paramIndex}`;
    values.push(endDate);
    paramIndex++;
  }
  
  // 添加部门条件
  if (departments && departments.length > 0) {
    sql += ` AND cl.department_id IN (${departments.map(() => `$${paramIndex++}`).join(',')})`;
    values.push(...departments);
  }
  
  // 添加助手ID条件
  if (assistantIds && assistantIds.length > 0) {
    sql += ` AND cl.assistant_id IN (${assistantIds.map(() => `$${paramIndex++}`).join(',')})`;
    values.push(...assistantIds);
  }
  
  // 分组和排序
  sql += `
    GROUP BY 
      sa.name,
      time
    ORDER BY 
      time,
      value DESC
  `;
  
  // 添加分页
  if (limit) {
    sql += ` LIMIT $${paramIndex}`;
    values.push(limit);
    paramIndex++;
    
    if (offset) {
      sql += ` OFFSET $${paramIndex}`;
      values.push(offset);
    }
  }
  
  return { sql, values };
};

/**
 * 获取时间周期的格式化函数
 * @param period 时间周期
 * @returns PostgreSQL日期格式化函数
 */
const getPeriodFormat = (period: 'day' | 'week' | 'month') => {
  switch (period) {
    case 'day':
      return "TO_CHAR(cl.created_at, 'YYYY-MM-DD HH24:00:00')";
    case 'week':
      return "TO_CHAR(cl.created_at, 'YYYY-WW')";
    case 'month':
      return "TO_CHAR(cl.created_at, 'YYYY-MM')";
    default:
      return "TO_CHAR(cl.created_at, 'YYYY-MM-DD HH24:00:00')";
  }
};

/**
 * 构建关键词分析查询
 * @param filters 查询过滤器
 * @returns 包含SQL查询和参数的对象
 */
export const keywordsQueryBuilder = (filters: AnalyticsFilters) => {
  const { startDate, endDate, departments, limit = 20 } = filters;
  
  // 构建基础查询
  let sql = `
    SELECT 
      keyword,
      COUNT(*) as count,
      AVG(sentiment) as sentiment_score
    FROM 
      keywords_analysis
    WHERE 
      1=1
  `;
  
  const values: any[] = [];
  let paramIndex = 1;
  
  // 添加时间范围条件
  if (startDate && endDate) {
    sql += ` AND created_at BETWEEN $${paramIndex} AND $${paramIndex + 1}`;
    values.push(startDate, endDate);
    paramIndex += 2;
  } else if (startDate) {
    sql += ` AND created_at >= $${paramIndex}`;
    values.push(startDate);
    paramIndex++;
  } else if (endDate) {
    sql += ` AND created_at <= $${paramIndex}`;
    values.push(endDate);
    paramIndex++;
  }
  
  // 添加部门条件
  if (departments && departments.length > 0) {
    sql += ` AND department_id IN (${departments.map(() => `$${paramIndex++}`).join(',')})`;
    values.push(...departments);
  }
  
  // 分组和排序
  sql += `
    GROUP BY 
      keyword
    ORDER BY 
      count DESC
    LIMIT $${paramIndex}
  `;
  
  values.push(limit);
  
  return { sql, values };
};