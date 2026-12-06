import { computed, readonly, ref } from 'vue';
import { defineStore } from 'pinia';
import { ProviderStatus } from '@shared/types/models/quota.model';
import type { ProviderId, QuotaSnapshot } from '@shared/types/models/quota.model';
import { DEFAULT_SETTINGS } from '@shared/types/models/settings.model';
import type { AppSettings } from '@shared/types/models/settings.model';
import type { Unsubscribe } from '@shared/types/api/ipc.types';
import type { QuotaWindowItem } from '@/types/quota-view.types';

const UPCOMING_RESET_LIMIT = 4;

const toErrorMessage = (error: unknown): string => (error instanceof Error ? error.message : '發生未知錯誤');

export const useQuotaStore = defineStore('quota', () => {
  const snapshot = ref<QuotaSnapshot>({ providerList: [], syncedAt: null, isSyncing: false });
  const settings = ref<AppSettings>({ ...DEFAULT_SETTINGS, pausedProviderIdList: [] });
  const isReady = ref(false);
  const errorMessage = ref<string | null>(null);
  let unsubscribeList: Unsubscribe[] = [];

  /**
   * 使用者開啟監控的工具（關閉的不顯示卡片）
   * 以設定的不監控清單為準：未安裝的工具關閉監控後狀態仍是 NotFound，且按下開關時不必等同步完成
   */
  const visibleProviderList = computed(() =>
    snapshot.value.providerList.filter((provider) =>
      provider.status !== ProviderStatus.Paused && !settings.value.pausedProviderIdList.includes(provider.id),
    ),
  );

  const liveWindowItemList = computed<QuotaWindowItem[]>(() =>
    visibleProviderList.value
      .filter((provider) => provider.status === ProviderStatus.Live)
      .flatMap((provider) => provider.windowList.map((window) => ({ providerId: provider.id, window }))),
  );

  /** 用量最高的額度，給系統匣「最需注意」使用 */
  const attentionItem = computed<QuotaWindowItem | null>(() =>
    [...liveWindowItemList.value]
      .filter((item) => item.window.usedPercent !== null)
      .sort((a, b) => (b.window.usedPercent ?? 0) - (a.window.usedPercent ?? 0))[0] ?? null,
  );

  /** 即將重置的額度，依時間先後排序 */
  const upcomingResetList = computed<QuotaWindowItem[]>(() =>
    liveWindowItemList.value
      .filter((item) => item.window.resetsAt !== null)
      .sort((a, b) => Date.parse(a.window.resetsAt ?? '') - Date.parse(b.window.resetsAt ?? ''))
      .slice(0, UPCOMING_RESET_LIMIT),
  );

  /**
   * 讀取目前結果與設定，並訂閱主程序的更新
   */
  async function init() {
    if (isReady.value) return;
    unsubscribeList = [
      window.quotaApi.onSnapshotUpdated((next) => { snapshot.value = next; }),
      window.quotaApi.onSettingsUpdated((next) => { settings.value = next; }),
    ];
    try {
      [snapshot.value, settings.value] = await Promise.all([window.quotaApi.getSnapshot(), window.quotaApi.getSettings()]);
      isReady.value = true;
    } catch (error) {
      errorMessage.value = toErrorMessage(error);
    }
  }

  /** 取消訂閱主程序的更新 */
  function dispose() {
    unsubscribeList.forEach((unsubscribe) => unsubscribe());
    unsubscribeList = [];
    isReady.value = false;
  }

  /** 立即同步所有工具 */
  async function sync() {
    errorMessage.value = null;
    try {
      snapshot.value = await window.quotaApi.sync();
    } catch (error) {
      errorMessage.value = `同步失敗：${toErrorMessage(error)}`;
    }
  }

  /**
   * 更新部分設定
   * @param patch - 要更新的欄位
   */
  async function updateSettings(patch: Partial<AppSettings>) {
    errorMessage.value = null;
    try {
      settings.value = await window.quotaApi.updateSettings(patch);
    } catch (error) {
      errorMessage.value = `設定儲存失敗：${toErrorMessage(error)}`;
    }
  }

  /**
   * 開啟或關閉某個工具的監控
   * @param providerId - 工具
   * @param isMonitored - 是否監控
   */
  async function setProviderMonitored(providerId: ProviderId, isMonitored: boolean) {
    const otherIdList = settings.value.pausedProviderIdList.filter((id) => id !== providerId);
    await updateSettings({ pausedProviderIdList: isMonitored ? otherIdList : [...otherIdList, providerId] });
  }

  return {
    snapshot: readonly(snapshot),
    settings: readonly(settings),
    isReady: readonly(isReady),
    errorMessage: readonly(errorMessage),
    visibleProviderList,
    attentionItem,
    upcomingResetList,
    init,
    dispose,
    sync,
    updateSettings,
    setProviderMonitored,
  };
});
