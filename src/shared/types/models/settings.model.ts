import type { ProviderId } from './quota.model';

/** 外觀模式 */
export const ThemeMode = {
  System: 'system',
  Light: 'light',
  Dark: 'dark',
} as const;
export type ThemeMode = (typeof ThemeMode)[keyof typeof ThemeMode];

/** 重置提醒方式 */
export const ResetReminder = {
  AtReset: 'atReset',
  Before15Minutes: 'before15m',
  Off: 'off',
} as const;
export type ResetReminder = (typeof ResetReminder)[keyof typeof ResetReminder];

/** 使用者設定 */
export interface AppSettings {
  themeMode: ThemeMode
  /** 用量達到這個百分比時提醒 */
  alertThreshold: number
  resetReminder: ResetReminder
  /** 自動同步間隔（分鐘）；0 代表只手動同步 */
  syncIntervalMinutes: number
  /** 使用者關閉監控的工具 */
  pausedProviderIdList: ProviderId[]
  /** 是否已顯示過「已縮到系統匣」的提示 */
  hasShownTrayHint: boolean
  /** 登入系統時自動啟動（只在安裝版生效） */
  isLaunchAtLogin: boolean
  /** 定期到 GitHub Releases 檢查新版本（只在安裝版生效） */
  isAutoUpdateCheck: boolean
}

export const ALERT_THRESHOLD_LIST = [80, 90, 95] as const;
export const SYNC_INTERVAL_MINUTE_LIST = [5, 15, 0] as const;

export const DEFAULT_SETTINGS: AppSettings = {
  themeMode: ThemeMode.System,
  alertThreshold: 80,
  resetReminder: ResetReminder.AtReset,
  syncIntervalMinutes: 5,
  pausedProviderIdList: [],
  hasShownTrayHint: false,
  isLaunchAtLogin: false,
  isAutoUpdateCheck: true,
};
