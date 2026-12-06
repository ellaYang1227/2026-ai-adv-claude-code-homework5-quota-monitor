import { ProviderId } from '@shared/types/models/quota.model';

/**
 * 系統匣空間較小，把常見的額度名稱縮短
 * @param providerId - 工具
 * @param windowId - 額度 id
 * @param label - 完整名稱
 * @returns 短名稱，例如「5 小時」「每週」
 * @example
 * getShortWindowLabel('claude', 'five-hour', '5 小時工作階段') // '5 小時'
 */
export const getShortWindowLabel = (providerId: ProviderId, windowId: string, label: string): string => {
  if (windowId === 'five-hour') return '5 小時';
  if (windowId === 'weekly' || windowId === 'weekly-all') return '每週';
  if (providerId === ProviderId.Antigravity && windowId === 'five-hour-gemini') return 'Gemini 5 小時';
  if (providerId === ProviderId.Antigravity && windowId === 'five-hour-partner') return 'Claude/GPT 5 小時';
  return label;
};
