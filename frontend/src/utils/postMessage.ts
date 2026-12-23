// 简单的事件发射器实现
type EventCallback = (data?: any) => void;

interface EventEmitter {
  on(event: string, callback: EventCallback): () => void;
  emit(event: string, data?: any): void;
  off(event: string, callback?: EventCallback): void;
}

class SimpleEventEmitter implements EventEmitter {
  private events: Record<string, EventCallback[]> = {};

  on(event: string, callback: EventCallback): () => void {
    if (!this.events[event]) {
      this.events[event] = [];
    }
    this.events[event].push(callback);
    
    // 返回取消订阅的函数
    return () => {
      this.off(event, callback);
    };
  }

  emit(event: string, data?: any): void {
    if (!this.events[event]) return;
    
    this.events[event].forEach(callback => {
      try {
        callback(data);
      } catch (error) {
        console.error(`Error in event handler for ${event}:`, error);
      }
    });
  }

  off(event: string, callback?: EventCallback): void {
    if (!this.events[event]) return;
    
    if (callback) {
      // 移除特定的回调
      this.events[event] = this.events[event].filter(cb => cb !== callback);
    } else {
      // 移除所有回调
      delete this.events[event];
    }
  }
}

// 创建全局实例
const postMessageAPI = new SimpleEventEmitter();

export { postMessageAPI };
export default postMessageAPI;