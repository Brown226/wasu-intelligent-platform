# 添加关闭按钮到深度思考显示区域

## 需求描述

在聊天消息界面中，"深度思考"显示区域（🧠 已深度思考）的最左边添加一个关闭按钮，用来关闭/隐藏该消息的思考过程显示。

## 当前状态

`ThinkingProcess.tsx` 组件当前结构：
```tsx
<ThinkingHeader>
  <ThinkingIcon>🧠</ThinkingIcon>
  <ThinkingTitle>已深度思考</ThinkingTitle>
  <ExpandIcon>▶</ExpandIcon>
</ThinkingHeader>
```

## 实现方案

### 1. 修改 ThinkingProcess.tsx

在 `ThinkingHeader` 的最左边添加一个关闭按钮（X），点击后关闭整个思考过程显示。

**修改内容：**
- 添加 `onClose` 属性到组件接口
- 在 `ThinkingHeader` 左侧添加关闭按钮
- 关闭按钮样式：小号、灰色、hover 变红
- 点击后调用 `onClose` 回调

### 2. 修改 MessageBubble.tsx

在调用 `ThinkingProcess` 组件的地方，添加关闭状态管理：
- 添加 `showThinking` 状态
- 传递给 `ThinkingProcess` 的 `onClose` 回调
- 关闭后不再渲染 `ThinkingProcess` 组件

## 实现步骤

### 步骤 1：修改 ThinkingProcess.tsx

1. 添加 `onClose` 属性到 `ThinkingProcessProps` 接口
2. 添加 `CloseButton` 样式组件
3. 在 `ThinkingHeader` 最左侧渲染关闭按钮
4. 点击关闭按钮时调用 `onClose` 回调

### 步骤 2：修改 MessageBubble.tsx

1. 在消息渲染逻辑中添加 `showThinking` 状态
2. 传递给 `ThinkingProcess` 组件 `onClose` 属性
3. 当 `showThinking` 为 `false` 时不渲染 `ThinkingProcess`

## 预期效果

- 每个带有思考过程的消息，在思考区域头部左侧显示一个 X 按钮
- 点击 X 按钮后，该消息的思考过程区域被隐藏
- 页面刷新后思考区域会重新显示（非永久关闭）
- 不影响其他消息的思考过程显示

## 文件变更

1. `frontend/src/components/Chat/Common/ThinkingProcess.tsx`
   - 添加关闭按钮和 onClose 回调

2. `frontend/src/components/Chat/MainChat/MessageBubble.tsx`
   - 管理思考过程的显示/隐藏状态
