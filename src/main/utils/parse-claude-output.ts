import { QuotaWindowKind } from '@shared/types/models/quota.model';
import type { QuotaWindow } from '@shared/types/models/quota.model';
import { parseResetTime } from './parse-reset-time';

/** `claude auth status` 解析結果 */
export interface ClaudeAuthInfo {
  isLoggedIn: boolean
  /** 原始方案代碼，例如 `pro`、`max_5x` */
  planTier: string | null
}

/** `claude -p "/usage"` 的單行用量 */
export interface ClaudeUsageLine {
  scope: 'session' | 'week'
  /** 括號內的範圍，例如 `all models`、`Fable`；工作階段沒有 */
  modelScope: string | null
  usedPercent: number
  resetText: string | null
}

// eslint-disable-next-line no-control-regex
const ANSI_PATTERN = /\x1B\[[0-9;]*[A-Za-z]/g;
// 例：「Current session: 19% used · resets Dec 6, 4:20pm (Asia/Taipei)」
// 新版（實測 2.1.346）中間多了進度：「Current session: 3% used · 28m of 5h · resets Dec 13, 8:40pm (Asia/Taipei)」，used 與 resets 之間的段落一律略過
const USAGE_LINE_PATTERN = /^Current (session|week)(?:\s*\(([^)]+)\))?:\s*(\d+(?:\.\d+)?)%\s*used(?:\s*[·•|-](?!\s*resets\b)[^·•|]+)*(?:\s*[·•|-]\s*resets\s+(.+))?$/i;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null;

/**
 * 解析 `claude auth status` 的 JSON 輸出
 * @param output - 指令的標準輸出
 * @returns 登入狀態與方案；輸出不是預期的 JSON 時視為未登入
 */
export const parseClaudeAuth = (output: string): ClaudeAuthInfo => {
  try {
    const data: unknown = JSON.parse(output);
    if (!isRecord(data)) return { isLoggedIn: false, planTier: null };
    const planValue = data.planTier ?? data.subscriptionType;
    return {
      isLoggedIn: data.loggedIn === true,
      planTier: typeof planValue === 'string' && planValue !== '' ? planValue : null,
    };
  } catch (_error) {
    return { isLoggedIn: false, planTier: null };
  }
};

/**
 * 從 `claude -p "/usage"` 的輸出取出用量行
 * @param output - 指令的標準輸出（可含 ANSI 色碼）
 * @returns 解析到的用量行；格式改變導致完全解析不到時回傳空陣列
 */
export const parseClaudeUsage = (output: string): ClaudeUsageLine[] =>
  output
    .replace(ANSI_PATTERN, '')
    .split(/\r?\n/)
    .map((line) => line.trim().match(USAGE_LINE_PATTERN))
    .filter((match): match is RegExpMatchArray => match !== null)
    .map(([, scope, modelScope, usedPercent, resetText]) => ({
      scope: scope.toLowerCase() === 'session' ? 'session' : 'week',
      modelScope: modelScope?.trim() ?? null,
      usedPercent: Number(usedPercent),
      resetText: resetText?.trim() ?? null,
    }));

const isAllModelScope = (modelScope: string | null): boolean =>
  modelScope === null || /^all/i.test(modelScope);

const toSlug = (text: string): string => text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

/**
 * 把用量行轉成畫面使用的額度資料
 * @param lineList - parseClaudeUsage 的結果
 * @param now - 目前時間，用來推算重置時間的年份
 * @returns 額度清單，順序與 CLI 輸出相同
 */
export const toClaudeQuotaWindowList = (lineList: ClaudeUsageLine[], now: Date): QuotaWindow[] =>
  lineList.map((line) => {
    const usage = {
      usedPercent: line.usedPercent,
      resetsAt: line.resetText ? parseResetTime(line.resetText, now) : null,
    };

    if (line.scope === 'session') {
      return { ...usage, id: 'five-hour', kind: QuotaWindowKind.FiveHour, label: '5 小時工作階段', code: '5H SESSION', ruleText: '滾動計算' };
    }
    if (isAllModelScope(line.modelScope)) {
      return { ...usage, id: 'weekly-all', kind: QuotaWindowKind.Weekly, label: '每週總用量', code: 'WEEKLY', ruleText: '每週固定時間' };
    }

    const modelName = line.modelScope ?? '';
    return {
      ...usage,
      id: `weekly-${toSlug(modelName)}`,
      kind: QuotaWindowKind.Weekly,
      label: `每週 ${modelName} 用量`,
      code: `WEEKLY · ${modelName.toUpperCase()}`,
      ruleText: '模型子上限',
    };
  });
