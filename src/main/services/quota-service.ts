import { PROVIDER_ORDER } from '@shared/constants/PROVIDER_META';
import { ProviderStatus } from '@shared/types/models/quota.model';
import type { ProviderId, ProviderSnapshot, QuotaSnapshot } from '@shared/types/models/quota.model';
import { createSnapshot, toErrorMessage } from '../providers/create-snapshot';
import type { QuotaProvider } from '../providers/provider.types';

export interface QuotaService {
  getSnapshot: () => QuotaSnapshot
  /** 同步所有工具；同步進行中再呼叫會共用同一次結果 */
  sync: () => Promise<QuotaSnapshot>
}

interface QuotaServiceOptions {
  providerList: QuotaProvider[]
  getPausedProviderIdList: () => ProviderId[]
  /** 每次結果變動（包含開始同步）時呼叫 */
  onUpdate: (snapshot: QuotaSnapshot) => void
}

/**
 * 建立用量同步服務
 * @param options.providerList - 要偵測的工具
 * @param options.getPausedProviderIdList - 取得使用者關閉監控的工具，這些工具只檢查是否安裝
 * @param options.onUpdate - 結果變動時的通知
 * @returns 同步服務
 */
export const createQuotaService = (options: QuotaServiceOptions): QuotaService => {
  let snapshot: QuotaSnapshot = { providerList: [], syncedAt: null, isSyncing: false };
  let runningSync: Promise<QuotaSnapshot> | null = null;

  const setSnapshot = (next: QuotaSnapshot) => {
    snapshot = next;
    options.onUpdate(snapshot);
  };

  const checkProvider = async (provider: QuotaProvider, now: Date): Promise<ProviderSnapshot> => {
    try {
      if (options.getPausedProviderIdList().includes(provider.id)) {
        const isInstalled = await provider.isInstalled();
        return createSnapshot(provider.id, isInstalled ? ProviderStatus.Paused : ProviderStatus.NotFound);
      }
      return await provider.check(now);
    } catch (error) {
      // provider 內部已處理預期錯誤；這裡攔下非預期錯誤，避免一個工具失敗拖垮整次同步
      return createSnapshot(provider.id, ProviderStatus.Offline, { errorMessage: toErrorMessage(error) });
    }
  };

  const runSync = async (): Promise<QuotaSnapshot> => {
    setSnapshot({ ...snapshot, isSyncing: true });
    const now = new Date();
    const resultList = await Promise.all(options.providerList.map((provider) => checkProvider(provider, now)));
    const providerList = [...resultList].sort((a, b) => PROVIDER_ORDER.indexOf(a.id) - PROVIDER_ORDER.indexOf(b.id));
    setSnapshot({ providerList, syncedAt: new Date().toISOString(), isSyncing: false });
    return snapshot;
  };

  return {
    getSnapshot: () => snapshot,
    sync: () => {
      runningSync ??= runSync().finally(() => {
        runningSync = null;
      });
      return runningSync;
    },
  };
};
