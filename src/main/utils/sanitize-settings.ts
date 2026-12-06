import { ProviderId } from '@shared/types/models/quota.model';
import {
  ALERT_THRESHOLD_LIST,
  DEFAULT_SETTINGS,
  ResetReminder,
  SYNC_INTERVAL_MINUTE_LIST,
  ThemeMode,
} from '@shared/types/models/settings.model';
import type { AppSettings } from '@shared/types/models/settings.model';

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const pickOneOf = <T>(value: unknown, allowedList: readonly T[], fallback: T): T =>
  allowedList.includes(value as T) ? (value as T) : fallback;

/**
 * 驗證並補齊設定，不合法的欄位改用預設值
 * @param raw - 從設定檔讀到的內容，或畫面送來的部分設定與現有設定合併後的結果
 * @returns 一定合法的完整設定
 * @example
 * sanitizeSettings({ alertThreshold: 90 })   // 其餘欄位為預設值
 * sanitizeSettings({ alertThreshold: 42 })   // alertThreshold 回到預設的 80
 */
export const sanitizeSettings = (raw: unknown): AppSettings => {
  if (!isRecord(raw)) return { ...DEFAULT_SETTINGS, pausedProviderIdList: [] };

  const providerIdList = Object.values(ProviderId);
  const pausedProviderIdList = Array.isArray(raw.pausedProviderIdList)
    ? [...new Set(raw.pausedProviderIdList.filter((id): id is ProviderId => providerIdList.includes(id)))]
    : [];

  return {
    themeMode: pickOneOf(raw.themeMode, Object.values(ThemeMode), DEFAULT_SETTINGS.themeMode),
    alertThreshold: pickOneOf(raw.alertThreshold, ALERT_THRESHOLD_LIST, DEFAULT_SETTINGS.alertThreshold),
    resetReminder: pickOneOf(raw.resetReminder, Object.values(ResetReminder), DEFAULT_SETTINGS.resetReminder),
    syncIntervalMinutes: pickOneOf(raw.syncIntervalMinutes, SYNC_INTERVAL_MINUTE_LIST, DEFAULT_SETTINGS.syncIntervalMinutes),
    pausedProviderIdList,
    hasShownTrayHint: raw.hasShownTrayHint === true,
    isLaunchAtLogin: raw.isLaunchAtLogin === true,
    // 預設開啟：只有明確關閉才停止檢查
    isAutoUpdateCheck: raw.isAutoUpdateCheck !== false,
  };
};
