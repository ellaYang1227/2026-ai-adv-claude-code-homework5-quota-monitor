/** 監控的 AI 工具 */
export const ProviderId = {
  Claude: 'claude',
  Codex: 'codex',
  Antigravity: 'antigravity',
} as const;
export type ProviderId = (typeof ProviderId)[keyof typeof ProviderId];

/**
 * 工具的偵測狀態
 * - Live：已安裝、已登入、讀得到用量
 * - Offline：已安裝、已登入，但讀不到用量
 * - SignedOut：已安裝、未登入
 * - NotFound：這台電腦未安裝
 * - Paused：已安裝，但使用者關閉了監控
 */
export const ProviderStatus = {
  Live: 'live',
  Offline: 'offline',
  SignedOut: 'signedOut',
  NotFound: 'notFound',
  Paused: 'paused',
} as const;
export type ProviderStatus = (typeof ProviderStatus)[keyof typeof ProviderStatus];

/** 額度的計算週期 */
export const QuotaWindowKind = {
  FiveHour: 'fiveHour',
  Weekly: 'weekly',
} as const;
export type QuotaWindowKind = (typeof QuotaWindowKind)[keyof typeof QuotaWindowKind];

/** 單一額度（例如 Claude 的 5 小時工作階段） */
export interface QuotaWindow {
  /** 同一工具內唯一的識別碼，例如 `five-hour`、`weekly-all` */
  id: string
  kind: QuotaWindowKind
  /** 中文名稱，例如「5 小時工作階段」 */
  label: string
  /** 英文代碼，例如「5H SESSION」 */
  code: string
  /** 已使用百分比；讀不到時為 null */
  usedPercent: number | null
  /** 下次重置時間（ISO 字串）；讀不到時為 null */
  resetsAt: string | null
  /** 計算方式簡述，例如「滾動計算」 */
  ruleText: string
}

/** 單一工具的偵測與用量結果 */
export interface ProviderSnapshot {
  id: ProviderId
  status: ProviderStatus
  /** 方案名稱，例如「Pro」；偵測不到時為 null */
  plan: string | null
  /** 資料來源說明，例如「claude /usage」 */
  source: string
  windowList: QuotaWindow[]
  /** 讀取失敗的原因，顯示給使用者看 */
  errorMessage: string | null
  /** 這次偵測的時間（ISO 字串） */
  checkedAt: string
}

/** 所有工具的最新結果 */
export interface QuotaSnapshot {
  providerList: ProviderSnapshot[]
  /** 最後一次完成同步的時間（ISO 字串）；尚未同步時為 null */
  syncedAt: string | null
  isSyncing: boolean
}
