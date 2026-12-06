import { describe, expect, it } from 'vitest';
import { DEFAULT_SETTINGS } from '../../src/shared/types/models/settings.model';
import { formatPlanName } from '../../src/main/utils/format-plan-name';
import { sanitizeSettings } from '../../src/main/utils/sanitize-settings';

describe('formatPlanName', () => {
  it('轉成首字大寫，倍數維持小寫', () => {
    expect(formatPlanName('pro')).toBe('Pro');
    expect(formatPlanName('max_5x')).toBe('Max 5x');
    expect(formatPlanName('ENTERPRISE')).toBe('Enterprise');
  });

  it('沒有方案時回傳 null', () => {
    expect(formatPlanName(null)).toBeNull();
    expect(formatPlanName('  ')).toBeNull();
  });
});

describe('sanitizeSettings', () => {
  it('不是物件時回傳預設值', () => {
    expect(sanitizeSettings(null)).toEqual(DEFAULT_SETTINGS);
    expect(sanitizeSettings('broken')).toEqual(DEFAULT_SETTINGS);
  });

  it('保留合法值，補齊缺少的欄位', () => {
    expect(sanitizeSettings({ alertThreshold: 90, themeMode: 'dark' })).toEqual({
      ...DEFAULT_SETTINGS,
      alertThreshold: 90,
      themeMode: 'dark',
    });
  });

  it('不合法的值改回預設', () => {
    const result = sanitizeSettings({ alertThreshold: 42, syncIntervalMinutes: 1, resetReminder: 'loud', themeMode: 'pink' });
    expect(result.alertThreshold).toBe(DEFAULT_SETTINGS.alertThreshold);
    expect(result.syncIntervalMinutes).toBe(DEFAULT_SETTINGS.syncIntervalMinutes);
    expect(result.resetReminder).toBe(DEFAULT_SETTINGS.resetReminder);
    expect(result.themeMode).toBe(DEFAULT_SETTINGS.themeMode);
  });

  it('關閉監控清單只留下已知的工具並去除重複', () => {
    expect(sanitizeSettings({ pausedProviderIdList: ['codex', 'codex', 'unknown', 3] }).pausedProviderIdList).toEqual(['codex']);
  });

  it('開機自動啟動只接受 true，其餘視為關閉', () => {
    expect(sanitizeSettings({ isLaunchAtLogin: true }).isLaunchAtLogin).toBe(true);
    expect(sanitizeSettings({ isLaunchAtLogin: 'yes' }).isLaunchAtLogin).toBe(false);
  });

  it('自動檢查更新預設開啟，只有明確設為 false 才關閉', () => {
    expect(sanitizeSettings({}).isAutoUpdateCheck).toBe(true);
    expect(sanitizeSettings({ isAutoUpdateCheck: 'no' }).isAutoUpdateCheck).toBe(true);
    expect(sanitizeSettings({ isAutoUpdateCheck: false }).isAutoUpdateCheck).toBe(false);
  });

  it('允許 0 分鐘（只手動同步）', () => {
    expect(sanitizeSettings({ syncIntervalMinutes: 0 }).syncIntervalMinutes).toBe(0);
  });
});
