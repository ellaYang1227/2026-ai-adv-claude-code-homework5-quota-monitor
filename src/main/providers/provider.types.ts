import type { ProviderId, ProviderSnapshot } from '@shared/types/models/quota.model';

/** 一個 AI 工具的偵測與用量讀取 */
export interface QuotaProvider {
  id: ProviderId
  /** 只檢查是否安裝（不呼叫會耗時的指令），用在關閉監控的工具 */
  isInstalled: () => Promise<boolean>
  /** 完整偵測：安裝、登入、用量 */
  check: (now: Date) => Promise<ProviderSnapshot>
}
