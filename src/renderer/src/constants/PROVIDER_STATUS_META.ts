import { ProviderStatus } from '@shared/types/models/quota.model';

export interface ProviderStatusMeta {
  /** 狀態標籤，儀表板與系統匣共用同一組代碼 */
  code: string
  tone: 'accent' | 'warn' | 'muted'
}

export const PROVIDER_STATUS_META: Record<ProviderStatus, ProviderStatusMeta> = {
  [ProviderStatus.Live]: { code: 'LIVE', tone: 'accent' },
  [ProviderStatus.Offline]: { code: 'OFFLINE', tone: 'warn' },
  [ProviderStatus.SignedOut]: { code: 'SIGNED OUT', tone: 'muted' },
  [ProviderStatus.NotFound]: { code: 'NOT FOUND', tone: 'muted' },
  [ProviderStatus.Paused]: { code: 'PAUSED', tone: 'muted' },
};
