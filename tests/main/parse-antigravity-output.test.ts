import { describe, expect, it } from 'vitest';
import { QuotaWindowKind } from '../../src/shared/types/models/quota.model';
import { AgyUsageState, classifyAgyUsage, parseAgyUsage, toAgyErrorMessage } from '../../src/main/utils/parse-antigravity-output';

// agy 1.5.25 未登入時實際取得的輸出（2026-12-06）
const SIGNED_OUT_RESULT = {
  exitCode: 1,
  stdout: '',
  stderr: 'Error: Please sign in to view account usage. Launch the CLI without arguments to sign in.\n',
};

describe('classifyAgyUsage', () => {
  it('實際的未登入輸出判斷為未登入', () => {
    expect(classifyAgyUsage(SIGNED_OUT_RESULT)).toBe(AgyUsageState.SignedOut);
  });

  it('成功結束視為已登入', () => {
    expect(classifyAgyUsage({ exitCode: 0, stdout: '{}', stderr: '' })).toBe(AgyUsageState.SignedIn);
  });

  it('其他錯誤不誤判為未登入', () => {
    expect(classifyAgyUsage({ exitCode: 1, stdout: '', stderr: 'Error: network unreachable' })).toBe(AgyUsageState.Failed);
  });
});

describe('toAgyErrorMessage', () => {
  it('去掉 Error: 前綴並只取第一行', () => {
    expect(toAgyErrorMessage({ exitCode: 1, stdout: '', stderr: 'Error: network unreachable\nmore detail' })).toBe('network unreachable');
  });

  it('沒有輸出時回傳 null', () => {
    expect(toAgyErrorMessage({ exitCode: 1, stdout: '', stderr: '  \n' })).toBeNull();
  });
});

// agy 1.5.25 已登入（Free 方案）時實際取得的輸出（2026-12-06），只保留解析會用到的欄位
const SIGNED_IN_FREE_STDOUT = JSON.stringify({
  status: 'SUCCESS',
  response: 'Gemini Models\tWeekly Limit Remaining\t100%\t2026-12-13T13:36:19Z\n',
  usage: { total_tokens: 0 },
  command: {
    name: 'usage',
    data: {
      groups: [{
        name: 'Gemini Models',
        description: 'Models within this group: Gemini 4 Hydrogen',
        buckets: [{ id: 'gemini-weekly', name: 'Weekly Limit Remaining', window: 'weekly', remaining_fraction: 1, reset_time: '2026-12-13T13:36:19Z' }],
      }],
    },
  },
});

describe('parseAgyUsage', () => {
  it('解析實際的 Free 方案輸出', () => {
    expect(parseAgyUsage(SIGNED_IN_FREE_STDOUT)).toEqual([{
      id: 'weekly-gemini',
      kind: QuotaWindowKind.Weekly,
      label: 'Gemini 模型 · 每週上限',
      code: 'WEEKLY · GEMINI',
      usedPercent: 0,
      resetsAt: '2026-12-13T13:36:19.000Z',
      ruleText: '每週重置',
    }]);
  });

  it('剩餘比例換算成已使用百分比，5 小時排在每週前面', () => {
    const stdout = JSON.stringify({ command: { data: { groups: [
      { name: 'Gemini Models', buckets: [
        { window: 'weekly', remaining_fraction: 0.25, reset_time: '2026-12-13T00:00:00Z' },
        { window: 'five_hour', remaining_fraction: 0.6, reset_time: '2026-12-06T18:00:00Z' },
      ] },
      { name: 'Claude and GPT Models', buckets: [{ window: 'five_hour', remaining_fraction: 0, reset_time: null }] },
    ] } } });
    expect(parseAgyUsage(stdout).map((window) => [window.id, window.usedPercent, window.resetsAt])).toEqual([
      ['five-hour-gemini', 40, '2026-12-06T18:00:00.000Z'],
      ['five-hour-partner', 100, null],
      ['weekly-gemini', 75, '2026-12-13T00:00:00.000Z'],
    ]);
  });

  it('不認得的模型群組沿用原名稱', () => {
    const stdout = JSON.stringify({ command: { data: { groups: [{ name: 'Other Models', buckets: [{ window: 'weekly', remaining_fraction: 0.5 }] }] } } });
    expect(parseAgyUsage(stdout)[0]).toMatchObject({ id: 'weekly-other-models', label: 'Other Models · 每週上限', usedPercent: 50 });
  });

  it('不是 JSON、缺少 groups 或缺少剩餘比例時不產生額度', () => {
    expect(parseAgyUsage('not json')).toEqual([]);
    expect(parseAgyUsage('{"command":{"data":{}}}')).toEqual([]);
    expect(parseAgyUsage(JSON.stringify({ command: { data: { groups: [{ name: 'Gemini Models', buckets: [{ window: 'weekly' }] }] } } }))).toEqual([]);
  });
});
