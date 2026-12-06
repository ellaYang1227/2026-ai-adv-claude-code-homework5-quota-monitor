import type { DeepReadonly } from 'vue';
import type { ProviderId, ProviderSnapshot, QuotaWindow } from '@shared/types/models/quota.model';

/** 畫面使用的唯讀工具資料（來自 store 的 readonly 狀態） */
export type ProviderView = DeepReadonly<ProviderSnapshot>;

/** 畫面使用的唯讀額度資料 */
export type QuotaWindowView = DeepReadonly<QuotaWindow>;

/** 跨工具排序用的額度項目 */
export interface QuotaWindowItem {
  providerId: ProviderId
  window: QuotaWindowView
}

/** 下拉選單選項 */
export interface SelectOption<T extends string | number> {
  value: T
  label: string
}
