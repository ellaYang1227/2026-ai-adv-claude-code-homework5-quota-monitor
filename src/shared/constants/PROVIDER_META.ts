import { ProviderId, QuotaWindowKind } from '../types/models/quota.model';
import type { QuotaWindow } from '../types/models/quota.model';

/** 額度定義（不含用量數值） */
export type QuotaWindowDefinition = Omit<QuotaWindow, 'usedPercent' | 'resetsAt'>;

export interface ProviderMeta {
  id: ProviderId
  name: string
  vendor: string
  /** 兩個字母的代碼，例如「CL」 */
  code: string
  /** 讀不到用量時，用來顯示官方規則的額度清單 */
  fallbackWindowList: QuotaWindowDefinition[]
  /** 未登入時提示的登入指令；不適用時為 null */
  loginCommand: string | null
}

export const PROVIDER_META: Record<ProviderId, ProviderMeta> = {
  [ProviderId.Claude]: {
    id: ProviderId.Claude,
    name: 'Claude',
    vendor: 'Anthropic',
    code: 'CL',
    fallbackWindowList: [
      { id: 'five-hour', kind: QuotaWindowKind.FiveHour, label: '5 小時工作階段', code: '5H SESSION', ruleText: '滾動計算' },
      { id: 'weekly-all', kind: QuotaWindowKind.Weekly, label: '每週總用量', code: 'WEEKLY', ruleText: '每週固定時間' },
    ],
    loginCommand: 'claude auth login',
  },
  [ProviderId.Codex]: {
    id: ProviderId.Codex,
    name: 'Codex',
    vendor: 'OpenAI',
    code: 'CX',
    fallbackWindowList: [
      { id: 'five-hour', kind: QuotaWindowKind.FiveHour, label: '5 小時視窗', code: '5H WINDOW', ruleText: '滾動計算' },
      { id: 'weekly', kind: QuotaWindowKind.Weekly, label: '每週上限', code: 'WEEKLY', ruleText: '每週重置' },
    ],
    loginCommand: 'codex login',
  },
  [ProviderId.Antigravity]: {
    id: ProviderId.Antigravity,
    name: 'Antigravity',
    vendor: 'Google',
    code: 'AG',
    fallbackWindowList: [
      { id: 'five-hour-gemini', kind: QuotaWindowKind.FiveHour, label: 'Gemini 模型（5 小時）', code: '5H · GEMINI', ruleText: '每 5 小時刷新' },
      { id: 'five-hour-partner', kind: QuotaWindowKind.FiveHour, label: 'Claude / GPT 模型（5 小時）', code: '5H · CLAUDE / GPT', ruleText: '每 5 小時刷新' },
      { id: 'weekly', kind: QuotaWindowKind.Weekly, label: '每週上限', code: 'WEEKLY', ruleText: '達上限後停止刷新' },
    ],
    // 不帶參數執行 agy 會進入登入流程
    loginCommand: 'agy',
  },
};

/** 固定的顯示順序 */
export const PROVIDER_ORDER: ProviderId[] = [ProviderId.Claude, ProviderId.Codex, ProviderId.Antigravity];
