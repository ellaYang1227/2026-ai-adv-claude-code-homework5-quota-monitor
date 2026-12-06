import { describe, expect, it } from 'vitest';
import { formatCountdown, formatResetClock, formatSyncedAgo } from '../../src/renderer/src/utils/format-time';
import { formatPercent, getLitSegmentCount, getUsageTone } from '../../src/renderer/src/utils/usage-tone';
import { getShortWindowLabel } from '../../src/renderer/src/utils/window-label';

const now = new Date(2026, 11, 6, 14, 6);
const at = (...args: [number, number, number, number, number]) => new Date(...args).toISOString();

describe('formatCountdown', () => {
  it('依剩餘時間選擇單位', () => {
    expect(formatCountdown(at(2026, 11, 6, 16, 20), now)).toBe('2 小時 14 分');
    expect(formatCountdown(at(2026, 11, 6, 14, 20), now)).toBe('14 分');
    expect(formatCountdown(at(2026, 11, 10, 11, 0), now)).toBe('3 天 20 小時');
  });

  it('已過重置時間或未知時的文字', () => {
    expect(formatCountdown(at(2026, 11, 6, 14, 0), now)).toBe('重置中');
    expect(formatCountdown(null, now)).toBe('—');
  });
});

describe('formatResetClock', () => {
  it('今天只顯示時間，其他日子加上日期', () => {
    expect(formatResetClock(at(2026, 11, 6, 16, 20), now)).toBe('16:20');
    expect(formatResetClock(at(2026, 11, 10, 11, 0), now)).toBe('12/10 11:00');
    expect(formatResetClock(null, now)).toBe('—');
  });
});

describe('formatSyncedAgo', () => {
  it('顯示相對時間', () => {
    expect(formatSyncedAgo(null, now)).toBe('尚未同步');
    expect(formatSyncedAgo(at(2026, 11, 6, 14, 5), now)).toBe('1 分鐘前');
    expect(formatSyncedAgo(new Date(now.getTime() - 10_000).toISOString(), now)).toBe('剛剛');
    expect(formatSyncedAgo(at(2026, 11, 6, 9, 30), now)).toBe('09:30');
    expect(formatSyncedAgo(at(2026, 11, 5, 21, 10), now)).toBe('12/5 21:10');
  });
});

describe('usage tone', () => {
  it('≥90 危險、≥75 警告、其餘主色、沒有數值為 idle', () => {
    expect([getUsageTone(null), getUsageTone(74), getUsageTone(75), getUsageTone(90)]).toEqual(['idle', 'accent', 'warn', 'crit']);
  });

  it('20 格用量條：有用量至少亮 1 格，超過 100% 不溢出', () => {
    expect(getLitSegmentCount(0)).toBe(0);
    expect(getLitSegmentCount(1)).toBe(1);
    expect(getLitSegmentCount(62)).toBe(12);
    expect(getLitSegmentCount(130)).toBe(20);
    expect(getLitSegmentCount(null)).toBe(0);
  });

  it('百分比文字', () => {
    expect(formatPercent(62.4)).toBe('62%');
    expect(formatPercent(null)).toBe('—');
  });
});

describe('getShortWindowLabel', () => {
  it('縮短常見額度名稱，其餘維持原名', () => {
    expect(getShortWindowLabel('claude', 'five-hour', '5 小時工作階段')).toBe('5 小時');
    expect(getShortWindowLabel('claude', 'weekly-all', '每週總用量')).toBe('每週');
    expect(getShortWindowLabel('claude', 'weekly-fable', '每週 Fable 用量')).toBe('每週 Fable 用量');
  });

  it('Antigravity 依模型群組縮短，不認得的群組維持原名', () => {
    expect(getShortWindowLabel('antigravity', 'weekly-gemini', 'Gemini 模型 · 每週上限')).toBe('Gemini 每週');
    expect(getShortWindowLabel('antigravity', 'five-hour-partner', 'Claude / GPT 模型 · 5 小時')).toBe('Claude/GPT 5 小時');
    expect(getShortWindowLabel('antigravity', 'weekly-other-models', 'Other Models · 每週上限')).toBe('Other Models · 每週上限');
  });
});
