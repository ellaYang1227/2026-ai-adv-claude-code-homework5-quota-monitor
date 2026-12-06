import { QuotaWindowKind } from '@shared/types/models/quota.model';
import type { QuotaWindow } from '@shared/types/models/quota.model';
import { formatPlanName } from './format-plan-name';

interface CodexRateLimitWindow {
  usedPercent?: unknown
  windowDurationMins?: unknown
  resetsAt?: unknown
}

export interface CodexRateLimitInfo {
  /** 方案顯示名稱；未知時為 null */
  plan: string | null
  windowList: QuotaWindow[]
}

const FIVE_HOUR_MINUTES = 5 * 60;
const WEEK_MINUTES = 7 * 24 * 60;
const DAY_MINUTES = 24 * 60;

/** 依期間長度產生額度定義：5 小時與每週沿用官方規則的名稱，其他長度（例如 Free 的 30 天）依實際長度命名 */
const toWindowDefinition = (minutes: number): Omit<QuotaWindow, 'usedPercent' | 'resetsAt'> => {
  if (minutes === FIVE_HOUR_MINUTES) return { id: 'five-hour', kind: QuotaWindowKind.FiveHour, label: '5 小時視窗', code: '5H WINDOW', ruleText: '滾動計算' };
  if (minutes === WEEK_MINUTES) return { id: 'weekly', kind: QuotaWindowKind.Weekly, label: '每週上限', code: 'WEEKLY', ruleText: '每週重置' };

  const isDays = minutes % DAY_MINUTES === 0;
  const amount = isDays ? minutes / DAY_MINUTES : Math.round(minutes / 60);
  const unit = isDays ? '天' : '小時';
  return {
    id: `window-${minutes}`,
    kind: minutes >= DAY_MINUTES ? QuotaWindowKind.Weekly : QuotaWindowKind.FiveHour,
    label: `${amount} ${unit}上限`,
    code: `${amount}${isDays ? 'D' : 'H'} WINDOW`,
    ruleText: `每 ${amount} ${unit}重置`,
  };
};

const toQuotaWindow = (raw: unknown): QuotaWindow | null => {
  const window = raw as CodexRateLimitWindow | null;
  if (typeof window?.usedPercent !== 'number' || typeof window.windowDurationMins !== 'number' || window.windowDurationMins <= 0) return null;
  const resetsAt = typeof window.resetsAt === 'number' ? new Date(window.resetsAt * 1000).toISOString() : null;
  return {
    ...toWindowDefinition(window.windowDurationMins),
    usedPercent: Math.round(Math.min(100, Math.max(0, window.usedPercent))),
    resetsAt,
  };
};

/**
 * 把 `codex app-server` 的 `account/rateLimits/read` 結果轉成方案與額度清單
 * @param result - JSON-RPC 的 result
 * @returns 方案名稱與額度（短期間在前）；格式不符時額度為空陣列
 * @remarks codex-cli 0.174.0 實測格式：`rateLimits.primary` / `rateLimits.secondary` 各有
 * `usedPercent`（0–100）、`windowDurationMins`、`resetsAt`（Unix 秒），`rateLimits.planType` 為方案代碼
 * @example
 * // Free 方案：primary 為 30 天（43200 分鐘）→ { plan: 'Free', windowList: [{ id: 'window-43200', label: '30 天上限', ... }] }
 */
export const parseCodexRateLimits = (result: unknown): CodexRateLimitInfo => {
  const rateLimits = (result as { rateLimits?: { primary?: unknown, secondary?: unknown, planType?: unknown } } | null)?.rateLimits;
  if (rateLimits === undefined || rateLimits === null) return { plan: null, windowList: [] };

  const planType = typeof rateLimits.planType === 'string' && rateLimits.planType !== 'unknown' ? rateLimits.planType : null;
  const windowList = [rateLimits.primary, rateLimits.secondary]
    .map(toQuotaWindow)
    .filter((window): window is QuotaWindow => window !== null);

  return { plan: formatPlanName(planType), windowList };
};
