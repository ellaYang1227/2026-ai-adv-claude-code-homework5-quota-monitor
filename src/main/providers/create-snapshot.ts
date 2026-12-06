import { PROVIDER_META } from '@shared/constants/PROVIDER_META';
import { ProviderStatus } from '@shared/types/models/quota.model';
import type { ProviderId, ProviderSnapshot, QuotaWindow } from '@shared/types/models/quota.model';

/** 讀不到用量時，依官方規則列出額度（用量與重置時間皆為 null） */
export const createFallbackWindowList = (id: ProviderId): QuotaWindow[] =>
  PROVIDER_META[id].fallbackWindowList.map((definition) => ({ ...definition, usedPercent: null, resetsAt: null }));

/**
 * 建立單一工具的偵測結果
 * @param id - 工具
 * @param status - 偵測狀態
 * @param detail - 其餘欄位；未提供時依狀態給合理的預設值
 * @returns 偵測結果
 */
export const createSnapshot = (
  id: ProviderId,
  status: ProviderStatus,
  detail: Partial<Omit<ProviderSnapshot, 'id' | 'status'>> = {},
): ProviderSnapshot => ({
  id,
  status,
  plan: detail.plan ?? null,
  source: detail.source ?? '',
  windowList: detail.windowList ?? (status === ProviderStatus.Offline ? createFallbackWindowList(id) : []),
  errorMessage: detail.errorMessage ?? null,
  checkedAt: detail.checkedAt ?? new Date().toISOString(),
});

/** 把例外轉成給使用者看的文字 */
export const toErrorMessage = (error: unknown): string =>
  error instanceof Error ? error.message : '發生未知錯誤';
