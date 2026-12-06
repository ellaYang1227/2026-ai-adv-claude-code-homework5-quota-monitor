import { ProviderStatus } from '@shared/types/models/quota.model';

export interface ProviderStatusMeta {
  /** 儀表板狀態標籤 */
  code: string
  /** 系統匣與監控清單使用的中文標籤 */
  text: string
  tone: 'accent' | 'warn' | 'muted'
}

export const PROVIDER_STATUS_META: Record<ProviderStatus, ProviderStatusMeta> = {
  [ProviderStatus.Live]: { code: 'LIVE', text: '連線中', tone: 'accent' },
  [ProviderStatus.Offline]: { code: 'OFFLINE', text: '無法讀取', tone: 'warn' },
  [ProviderStatus.SignedOut]: { code: 'SIGNED OUT', text: '未登入', tone: 'muted' },
  [ProviderStatus.NotFound]: { code: 'NOT FOUND', text: '未安裝', tone: 'muted' },
  [ProviderStatus.Paused]: { code: 'PAUSED', text: '未監控', tone: 'muted' },
};
