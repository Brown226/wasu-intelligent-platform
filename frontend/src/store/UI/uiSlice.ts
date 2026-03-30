import { createSlice, PayloadAction } from '@reduxjs/toolkit'

interface UIState {
  showTimestamps: boolean
  fontSize: 'small' | 'medium' | 'large'
  theme: 'light' | 'dark'
  language: 'zh-CN' | 'en-US'
  sidebarCollapsed: boolean
  showThinking: boolean
  notifications: {
    enabled: boolean
    sound: boolean
  }
}

const initialState: UIState = {
  showTimestamps: true,
  fontSize: 'medium',
  theme: 'light',
  language: 'zh-CN',
  sidebarCollapsed: false,
  showThinking: false,
  notifications: {
    enabled: true,
    sound: false
  }
}

const uiSlice = createSlice({
  name: 'ui',
  initialState,
  reducers: {
    toggleSidebar(state) {
      state.sidebarCollapsed = !state.sidebarCollapsed
    },
    setFontSize(state, action: PayloadAction<UIState['fontSize']>) {
      state.fontSize = action.payload
    },
    setTheme(state, action: PayloadAction<UIState['theme']>) {
      state.theme = action.payload
    },
    setLanguage(state, action: PayloadAction<UIState['language']>) {
      state.language = action.payload
    },
    setShowTimestamps(state, action: PayloadAction<boolean>) {
      state.showTimestamps = action.payload
    },
    setShowThinking(state, action: PayloadAction<boolean>) {
      state.showThinking = action.payload
    },
    setNotifications(state, action: PayloadAction<UIState['notifications']>) {
      state.notifications = action.payload
    }
  }
})

export const {
  toggleSidebar,
  setFontSize,
  setTheme,
  setLanguage,
  setShowTimestamps,
  setShowThinking,
  setNotifications
} = uiSlice.actions

export default uiSlice.reducer
