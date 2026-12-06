import { describe, expect, it } from 'vitest';
import { QuotaWindowKind } from '../../src/shared/types/models/quota.model';
import { parseCodexRateLimits } from '../../src/main/utils/parse-codex-rate-limits';

// codex-cli 0.174.0 Free 方案實際取得的 account/rateLimits/read 結果（2026-12-06），只保留解析會用到的欄位
const FREE_RESULT = {
  ordinaryUsageAllowed: true,
  rateLimits: {
    limitId: 'codex',
    primary: { usedPercent: 0, windowDurationMins: 43200, resetsAt: 1799157030 },
    secondary: null,
    credits: { hasCredits: false, unlimited: false, balance: null },
    planType: 'free',
  },
};

describe('parseCodexRateLimits', () => {
  it('解析實際的 Free 方案結果（30 天期間）', () => {
    expect(parseCodexRateLimits(FREE_RESULT)).toEqual({
      plan: 'Free',
      windowList: [{
        id: 'window-43200',
        kind: QuotaWindowKind.Weekly,
        label: '30 天上限',
        code: '30D WINDOW',
        ruleText: '每 30 天重置',
        usedPercent: 0,
        resetsAt: new Date(1799157030 * 1000).toISOString(),
      }],
    });
  });

  it('5 小時與每週沿用官方規則名稱', () => {
    const result = parseCodexRateLimits({ rateLimits: {
      planType: 'plus',
      primary: { usedPercent: 42.6, windowDurationMins: 300, resetsAt: 1799000000 },
      secondary: { usedPercent: 120, windowDurationMins: 10080, resetsAt: null },
    } });
    expect(result.plan).toBe('Plus');
    expect(result.windowList.map((window) => [window.id, window.label, window.usedPercent, window.resetsAt])).toEqual([
      ['five-hour', '5 小時視窗', 43, new Date(1799000000 * 1000).toISOString()],
      ['weekly', '每週上限', 100, null],
    ]);
  });

  it('方案為 unknown 時不顯示方案', () => {
    expect(parseCodexRateLimits({ rateLimits: { planType: 'unknown', primary: null } }).plan).toBeNull();
  });

  it('格式不符時不產生額度', () => {
    expect(parseCodexRateLimits(null)).toEqual({ plan: null, windowList: [] });
    expect(parseCodexRateLimits({ rateLimits: { primary: { usedPercent: '10', windowDurationMins: 300 } } }).windowList).toEqual([]);
    expect(parseCodexRateLimits({ rateLimits: { primary: { usedPercent: 10, windowDurationMins: 0 } } }).windowList).toEqual([]);
  });
});
