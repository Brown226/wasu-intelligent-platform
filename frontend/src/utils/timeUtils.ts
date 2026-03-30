/**
 * 格式化时间显示
 * @param date 时间对象或时间戳
 * @returns 格式化后的时间字符串
 */
export function formatTime(date: Date | string | number): string {
  const d = new Date(date);
  const now = new Date();
  const diff = now.getTime() - d.getTime();
  const minutes = Math.floor(diff / 60000);
  const hours = Math.floor(diff / 3600000);
  const days = Math.floor(diff / 86400000);
  
  if (minutes < 1) {
    return '刚刚';
  }
  if (minutes < 60) {
    return `${minutes}分钟前`;
  }
  if (hours < 24) {
    return `${hours}小时前`;
  }
  if (days < 7) {
    return `${days}天前`;
  }
  
  return d.toLocaleDateString('zh-CN', {
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });
}

/**
 * 格式化时间为相对时间描述
 * @param date 时间对象或时间戳
 * @returns 相对时间描述字符串
 */
export function formatRelativeTime(date: Date | string | number): string {
  const d = new Date(date);
  const now = new Date();
  const diff = d.getTime() - now.getTime();
  const minutes = Math.floor(Math.abs(diff) / 60000);
  const hours = Math.floor(Math.abs(diff) / 3600000);
  const days = Math.floor(Math.abs(diff) / 86400000);
  
  if (diff < 0) {
    // 过去的时间
    if (minutes < 1) {
      return '刚刚';
    }
    if (minutes < 60) {
      return `${minutes}分钟前`;
    }
    if (hours < 24) {
      return `${hours}小时前`;
    }
    if (days < 7) {
      return `${days}天前`;
    }
  } else {
    // 未来的时间
    if (minutes < 60) {
      return `${minutes}分钟后`;
    }
    if (hours < 24) {
      return `${hours}小时后`;
    }
    if (days < 7) {
      return `${days}天后`;
    }
  }
  
  return d.toLocaleDateString('zh-CN', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
}

/**
 * 格式化时间为详细时间字符串
 * @param date 时间对象或时间戳
 * @returns 详细时间字符串
 */
export function formatDetailedTime(date: Date | string | number): string {
  const d = new Date(date);
  return d.toLocaleString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit'
  });
}