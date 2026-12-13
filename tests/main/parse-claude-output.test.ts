import { describe, expect, it } from 'vitest';
import { parseClaudeAuth, parseClaudeUsage, toClaudeQuotaWindowList } from '../../src/main/utils/parse-claude-output';

// 可行性測試時實際取得的輸出（2026-12-06）
const REAL_USAGE_OUTPUT = `You are currently using your subscription to power your Claude Code usage

Current session: 19% used · resets Dec 6, 4:20pm (Asia/Taipei)
Current week (all models): 7% used · resets Dec 10, 11am (Asia/Taipei)

What's contributing to your usage?
Approximate · sessions on this machine only · shares overlap

Last 24h · 62 requests · 4 sessions
  31%  Turn off claude-artifacts when you don't need it
`;

describe('parseClaudeUsage', () => {
  it('解析實際輸出，只取「Current」開頭的用量行', () => {
    expect(parseClaudeUsage(REAL_USAGE_OUTPUT)).toEqual([
      { scope: 'session', modelScope: null, usedPercent: 19, resetText: 'Dec 6, 4:20pm (Asia/Taipei)' },
      { scope: 'week', modelScope: 'all models', usedPercent: 7, resetText: 'Dec 10, 11am (Asia/Taipei)' },
    ]);
  });

  it('略過 used 與 resets 之間的進度段落（2.1.346 的實際輸出，2026-12-13）', () => {
    const output = `Current session: 3% used · 28m of 5h · resets Dec 13, 8:40pm (Asia/Taipei)
Current week (all models): 34% used · day 4 of 7 · resets Dec 17, 11am (Asia/Taipei)`;
    expect(parseClaudeUsage(output)).toEqual([
      { scope: 'session', modelScope: null, usedPercent: 3, resetText: 'Dec 13, 8:40pm (Asia/Taipei)' },
      { scope: 'week', modelScope: 'all models', usedPercent: 34, resetText: 'Dec 17, 11am (Asia/Taipei)' },
    ]);
  });

  it('有進度段落但沒有重置時間時仍讀得到用量', () => {
    expect(parseClaudeUsage('Current session: 3% used · 28m of 5h')).toEqual([
      { scope: 'session', modelScope: null, usedPercent: 3, resetText: null },
    ]);
  });

  it('移除 ANSI 色碼並支援 Windows 換行', () => {
    const output = '\x1B[1mCurrent session: 42% used · resets 4:20pm\x1B[0m\r\n';
    expect(parseClaudeUsage(output)).toEqual([
      { scope: 'session', modelScope: null, usedPercent: 42, resetText: '4:20pm' },
    ]);
  });

  it('沒有重置時間時 resetText 為 null', () => {
    expect(parseClaudeUsage('Current session: 0% used')).toEqual([
      { scope: 'session', modelScope: null, usedPercent: 0, resetText: null },
    ]);
  });

  it('格式完全改變時回傳空陣列', () => {
    expect(parseClaudeUsage('Usage: 19 percent')).toEqual([]);
  });
});

describe('toClaudeQuotaWindowList', () => {
  const now = new Date(2026, 11, 6, 14, 0);

  it('工作階段與全模型週用量對應到固定的 id', () => {
    const windowList = toClaudeQuotaWindowList(parseClaudeUsage(REAL_USAGE_OUTPUT), now);
    expect(windowList.map((window) => [window.id, window.kind, window.usedPercent])).toEqual([
      ['five-hour', 'fiveHour', 19],
      ['weekly-all', 'weekly', 7],
    ]);
    expect(new Date(windowList[0].resetsAt ?? '').getHours()).toBe(16);
  });

  it('模型子上限產生獨立的額度', () => {
    const [window] = toClaudeQuotaWindowList(
      [{ scope: 'week', modelScope: 'Fable', usedPercent: 18, resetText: null }],
      now,
    );
    expect(window).toMatchObject({ id: 'weekly-fable', label: '每週 Fable 用量', code: 'WEEKLY · FABLE', resetsAt: null });
  });
});

describe('parseClaudeAuth', () => {
  it('讀取登入狀態與方案（以 planTier 為主）', () => {
    const output = JSON.stringify({ loggedIn: true, subscriptionType: 'pro', planTier: 'max_5x' });
    expect(parseClaudeAuth(output)).toEqual({ isLoggedIn: true, planTier: 'max_5x' });
  });

  it('沒有 planTier 時改用 subscriptionType', () => {
    expect(parseClaudeAuth(JSON.stringify({ loggedIn: true, subscriptionType: 'pro' }))).toEqual({ isLoggedIn: true, planTier: 'pro' });
  });

  it('未登入或不是 JSON 時視為未登入', () => {
    expect(parseClaudeAuth(JSON.stringify({ loggedIn: false }))).toEqual({ isLoggedIn: false, planTier: null });
    expect(parseClaudeAuth('Not logged in')).toEqual({ isLoggedIn: false, planTier: null });
  });
});
