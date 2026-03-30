import { configureStore } from '@reduxjs/toolkit'
import chatReducer from './Chat/chatSlice'
import uiReducer from './UI/uiSlice'

const metaEnv = (import.meta as any)?.env ?? {}

export const store = configureStore({
  reducer: {
    chat: chatReducer,
    ui: uiReducer
  },
  devTools: (metaEnv.MODE || 'development') !== 'production',
  // 禁用序列化检查，允许存储Date对象
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware({
      serializableCheck: false
    })
})

export type RootState = ReturnType<typeof store.getState>
export type AppDispatch = typeof store.dispatch

export default store
