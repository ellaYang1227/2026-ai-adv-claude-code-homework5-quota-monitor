import { describe, expect, it } from 'vitest';
import { collectResetAlertList, collectUsageAlertList } from '../../src/main/utils/collect-alerts';
import type { ProviderSnapshot, QuotaSnapshot } from '../../src/shared/types/models/quota.model';

const RESETS_AT = new Date(2026, 11, 6, 16, 20).toISOString();

const createSnapshot = (usedPercent: number, status: ProviderSnapshot['status'] = 'live'): QuotaSnapshot => ({
  syncedAt: null,
  isSyncing: false,
  providerList: [{
    id: 'claude',
    status,
    plan: 'Pro',
    source: 'claude /usage',
    errorMessage: null,
    checkedAt: RESETS_AT,
    windowList: [{ id: 'five-hour', kind: 'fiveHour', label: '5 小時工作階段', code: '5H SESSION', usedPercent, resetsAt: RESETS_AT, ruleText: '' }],
  }],
});

describe('collectUsageAlertList', () => {
  it('達到門檻時通知一次', () => {
    const [alert] = collectUsageAlertList(createSnapshot(82), 80, new Set());
    expect(alert.title).toBe('Claude 額度已用 82%');
    expect(alert.key).toBe(`usage:claude:five-hour:${RESETS_AT}`);
  });

  it('未達門檻、已通知過或不是 Live 狀態時不通知', () => {
    expect(collectUsageAlertList(createSnapshot(79), 80, new Set())).toEqual([]);
    expect(collectUsageAlertList(createSnapshot(90), 80, new Set([`usage:claude:five-hour:${RESETS_AT}`]))).toEqual([]);
    expect(collectUsageAlertList(createSnapshot(90, 'offline'), 80, new Set())).toEqual([]);
  });
});

describe('collectResetAlertList', () => {
  const snapshot = createSnapshot(50);

  it('重置前 15 分鐘提醒', () => {
    const [alert] = collectResetAlertList(snapshot, 'before15m', new Date(2026, 11, 6, 16, 10), new Set());
    expect(alert.body).toBe('5 小時工作階段約 10 分鐘後重置。');
    expect(collectResetAlertList(snapshot, 'before15m', new Date(2026, 11, 6, 15, 50), new Set())).toEqual([]);
  });

  it('重置時提醒，但超過 10 分鐘才偵測到就不補發', () => {
    expect(collectResetAlertList(snapshot, 'atReset', new Date(2026, 11, 6, 16, 21), new Set())).toHaveLength(1);
    expect(collectResetAlertList(snapshot, 'atReset', new Date(2026, 11, 6, 16, 40), new Set())).toEqual([]);
    expect(collectResetAlertList(snapshot, 'atReset', new Date(2026, 11, 6, 16, 0), new Set())).toEqual([]);
  });

  it('選擇不通知時一律不提醒', () => {
    expect(collectResetAlertList(snapshot, 'off', new Date(2026, 11, 6, 16, 21), new Set())).toEqual([]);
  });
});
