import { QuotaWindowKind } from '@shared/types/models/quota.model';
import type { QuotaWindow } from '@shared/types/models/quota.model';
import type { CommandResult } from '../lib/command-runner';

/** `agy usage` 的結果分類 */
export const AgyUsageState = {
  SignedIn: 'signedIn',
  SignedOut: 'signedOut',
  Failed: 'failed',
} as const;
export type AgyUsageState = (typeof AgyUsageState)[keyof typeof AgyUsageState];

/** 未登入時 agy 回應「Please sign in to view account usage.」（agy 1.5.25 實測） */
const SIGNED_OUT_PATTERN = /please sign in|sign in to view/i;

/**
 * 判斷 `agy usage --json` 的執行結果
 * @param result - 指令結果
 * @returns 已登入、未登入或其他失敗
 * @example
 * classifyAgyUsage({ exitCode: 1, stdout: '', stderr: 'Error: Please sign in to view account usage.' }) // 'signedOut'
 */
export const classifyAgyUsage = (result: CommandResult): AgyUsageState => {
  if (SIGNED_OUT_PATTERN.test(`${result.stdout}\n${result.stderr}`)) return AgyUsageState.SignedOut;
  return result.exitCode === 0 ? AgyUsageState.SignedIn : AgyUsageState.Failed;
};

/**
 * 取出給使用者看的錯誤訊息（去掉 agy 自帶的「Error:」前綴）
 * @param result - 指令結果
 * @returns 第一行錯誤訊息；沒有內容時回傳 null
 */
export const toAgyErrorMessage = (result: CommandResult): string | null => {
  const firstLine = `${result.stderr}\n${result.stdout}`.split(/\r?\n/).map((line) => line.trim()).find(Boolean);
  return firstLine ? firstLine.replace(/^error:\s*/i, '') : null;
};

interface AgyUsageBucket {
  id?: unknown
  window?: unknown
  remaining_fraction?: unknown
  reset_time?: unknown
}

interface AgyUsageGroup {
  name?: unknown
  buckets?: unknown
}

/** 模型群組：Gemini 與 Claude / GPT 各自計算額度 */
const GROUP_LIST = [
  { key: 'gemini', pattern: /gemini/i, label: 'Gemini 模型', shortCode: 'GEMINI' },
  { key: 'partner', pattern: /claude|gpt|anthropic|openai|partner|third/i, label: 'Claude / GPT 模型', shortCode: 'CLAUDE / GPT' },
] as const;

const WINDOW_LIST = [
  { kind: QuotaWindowKind.FiveHour, idPrefix: 'five-hour', pattern: /five|5h|5_h|hour/i, label: '5 小時', code: '5H', ruleText: '每 5 小時刷新' },
  { kind: QuotaWindowKind.Weekly, idPrefix: 'weekly', pattern: /week/i, label: '每週上限', code: 'WEEKLY', ruleText: '每週重置' },
] as const;

const toGroup = (name: string) => {
  const group = GROUP_LIST.find((item) => item.pattern.test(name));
  if (group) return group;
  const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'other';
  return { key: slug, label: name, shortCode: name.toUpperCase() };
};

const toUsedPercent = (remainingFraction: unknown): number | null => {
  if (typeof remainingFraction !== 'number' || Number.isNaN(remainingFraction)) return null;
  const clamped = Math.min(1, Math.max(0, remainingFraction));
  return Math.round((1 - clamped) * 100);
};

const toResetsAt = (resetTime: unknown): string | null => {
  if (typeof resetTime !== 'string' || Number.isNaN(Date.parse(resetTime))) return null;
  return new Date(resetTime).toISOString();
};

/**
 * 把 `agy usage --json` 的輸出轉成額度清單
 * @param stdout - 指令輸出（JSON）
 * @returns 額度清單：5 小時在前、每週在後；無法解析時回傳空陣列
 * @remarks agy 1.5.25 實測格式：`command.data.groups[].buckets[]`，
 * 每個 bucket 有 `window`（例如 `weekly`）、`remaining_fraction`（剩餘比例 0–1）、`reset_time`（ISO）
 * @example
 * // Gemini 每週剩 100% → [{ id: 'weekly-gemini', label: 'Gemini 模型 · 每週上限', usedPercent: 0, ... }]
 */
export const parseAgyUsage = (stdout: string): QuotaWindow[] => {
  let payload: unknown;
  try {
    payload = JSON.parse(stdout);
  } catch (_error) {
    return [];
  }

  const groupList = (payload as { command?: { data?: { groups?: unknown } } })?.command?.data?.groups;
  if (!Array.isArray(groupList)) return [];

  const windowList = (groupList as AgyUsageGroup[]).flatMap((rawGroup) => {
    if (typeof rawGroup?.name !== 'string' || !Array.isArray(rawGroup.buckets)) return [];
    const group = toGroup(rawGroup.name);

    return (rawGroup.buckets as AgyUsageBucket[]).flatMap((bucket) => {
      const windowText = `${String(bucket?.window ?? '')} ${String(bucket?.id ?? '')}`;
      const definition = WINDOW_LIST.find((item) => item.pattern.test(windowText));
      const usedPercent = toUsedPercent(bucket?.remaining_fraction);
      if (definition === undefined || usedPercent === null) return [];

      return [{
        id: `${definition.idPrefix}-${group.key}`,
        kind: definition.kind,
        label: `${group.label} · ${definition.label}`,
        code: `${definition.code} · ${group.shortCode}`,
        usedPercent,
        resetsAt: toResetsAt(bucket.reset_time),
        ruleText: definition.ruleText,
      }];
    });
  });

  const kindOrder: QuotaWindowKind[] = [QuotaWindowKind.FiveHour, QuotaWindowKind.Weekly];
  return windowList.sort((a, b) => kindOrder.indexOf(a.kind) - kindOrder.indexOf(b.kind));
};
