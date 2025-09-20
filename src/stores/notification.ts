import { create } from 'zustand'

// 通知設定介面
interface NotificationSettings {
  email: {
    enabled: boolean
    address: string
    verified: boolean
  }
  line: {
    enabled: boolean
    userId: string
    verified: boolean
  }
  preferences: {
    arrivalNotification: boolean
    signNotification: boolean
    returnNotification: boolean
    quietHours: {
      enabled: boolean
      start: string // HH:MM format
      end: string // HH:MM format
    }
  }
}

// 通知記錄介面
interface NotificationLog {
  id: string
  type: 'arrival' | 'sign' | 'return'
  channel: 'email' | 'line'
  status: 'pending' | 'sent' | 'failed'
  message: string
  recipient: string
  sentAt: Date | null
  error: string | null
}

// 通知狀態介面
interface NotificationState {
  // 設定狀態
  settings: NotificationSettings
  isSettingsLoading: boolean
  settingsError: string | null
  
  // 通知記錄
  logs: NotificationLog[]
  isLogsLoading: boolean
  logsError: string | null
  
  // 操作狀態
  isBinding: boolean
  isSending: boolean
  
  // Actions
  setSettings: (settings: NotificationSettings) => void
  setSettingsLoading: (loading: boolean) => void
  setSettingsError: (error: string | null) => void
  
  setLogs: (logs: NotificationLog[]) => void
  setLogsLoading: (loading: boolean) => void
  setLogsError: (error: string | null) => void
  
  setBinding: (binding: boolean) => void
  setSending: (sending: boolean) => void
  
  // 設定操作
  updateEmailSettings: (email: string, enabled: boolean) => void
  updateLineSettings: (userId: string, enabled: boolean) => void
  updatePreferences: (preferences: Partial<NotificationSettings['preferences']>) => void
  
  // 通知操作
  addLog: (log: NotificationLog) => void
  updateLog: (id: string, updates: Partial<NotificationLog>) => void
  
  // 重置狀態
  reset: () => void
}

// 預設通知設定
const defaultSettings: NotificationSettings = {
  email: {
    enabled: false,
    address: '',
    verified: false
  },
  line: {
    enabled: false,
    userId: '',
    verified: false
  },
  preferences: {
    arrivalNotification: true,
    signNotification: true,
    returnNotification: true,
    quietHours: {
      enabled: false,
      start: '22:00',
      end: '08:00'
    }
  }
}

// 預設狀態
const defaultState = {
  settings: defaultSettings,
  isSettingsLoading: false,
  settingsError: null,
  logs: [],
  isLogsLoading: false,
  logsError: null,
  isBinding: false,
  isSending: false
}

export const useNotificationStore = create<NotificationState>((set) => ({
  ...defaultState,
  
  // 設定狀態操作
  setSettings: (settings) => set({ settings }),
  setSettingsLoading: (loading) => set({ isSettingsLoading: loading }),
  setSettingsError: (error) => set({ settingsError: error }),
  
  // 通知記錄操作
  setLogs: (logs) => set({ logs }),
  setLogsLoading: (loading) => set({ isLogsLoading: loading }),
  setLogsError: (error) => set({ logsError: error }),
  
  // 操作狀態
  setBinding: (binding) => set({ isBinding: binding }),
  setSending: (sending) => set({ isSending: sending }),
  
  // 設定操作
  updateEmailSettings: (address, enabled) => set((state) => ({
    settings: {
      ...state.settings,
      email: {
        address,
        enabled,
        verified: false
      }
    }
  })),
  updateLineSettings: (userId, enabled) => set((state) => ({
    settings: {
      ...state.settings,
      line: {
        userId,
        enabled,
        verified: false
      }
    }
  })),
  updatePreferences: (preferences) => set((state) => ({
    settings: {
      ...state.settings,
      preferences: {
        ...state.settings.preferences,
        ...preferences
      }
    }
  })),
  
  // 通知操作
  addLog: (log) => set((state) => ({
    logs: [log, ...state.logs]
  })),
  updateLog: (id, updates) => set((state) => ({
    logs: state.logs.map(log => 
      log.id === id ? { ...log, ...updates } : log
    )
  })),
  
  // 重置狀態
  reset: () => set(defaultState)
}))
