/**
 * @file main.tsx
 * @description 应用程序入口文件，负责将React应用挂载到DOM
 * 
 * @purpose 作为应用程序的入口点，初始化React应用并将其渲染到DOM中
 * 
 * @features
 * - 应用初始化：创建React根节点并渲染应用
 * - 严格模式：启用React严格模式进行开发时检查
 * - DOM挂载：将应用挂载到ID为'root'的DOM元素
 * - 类型安全：使用TypeScript确保类型安全
 * 
 * @dependencies
 * - React: React核心库
 * - ReactDOM: React DOM渲染库
 * - App: 应用程序主组件
 * - index.css: 全局样式文件
 * 
 * @usage
 * ```html
 * <!-- 在public/index.html中 -->
 * <div id="root"></div>
 * ```
 * 
 * @notes
 * - 使用React 18的createRoot API而不是旧的render方法
 * - React.StrictMode会在开发模式下进行额外的检查和警告
 * - 这是应用程序的入口点，所有其他组件都从这里开始渲染
 * - 如果需要添加全局错误边界或性能监控，可以在这里实现
 * - 在生产环境中，可以移除StrictMode以提高性能
 * 
 * @author 系统开发团队
 * @version 1.0.0
 * @date 2023-12-15
 */

import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.tsx'
import './index.css'

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)

