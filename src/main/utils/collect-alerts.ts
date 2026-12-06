import { PROVIDER_META } from '@shared/constants/PROVIDER_META';
import { ProviderStatus } from '@shared/types/models/quota.model';
import type { ProviderSnapshot, QuotaSnapshot, QuotaWindow } from '@shared/types/models/quota.model';
import { ResetReminder } from '@shared/types/models/settings.model';

/** 要發出的系統通知 */
export interface AlertMessage {
  /** 去重用的鍵；同一個額度在同一個重置週期只通知一次 */
  key: string
  title: string
  body: string
}

const MINUTE_MS = 60 * 1000;
const REMIND_BEFORE_MS = 15 * MINUTE_MS;
/** 重置後超過這段時間才偵測到（例如電腦睡眠），就不再補發「已重置」通知 */
const RESET_GRACE_MS = 10 * MINUTE_MS;

const forEachLiveWindow = (
  snapshot: QuotaSnapshot,
  collect: (provider: ProviderSnapshot, window: QuotaWindow) => AlertMessage | null,
): AlertMessage[] =>
  snapshot.providerList
    .filter((provider) => provider.status === ProviderStatus.Live)
    .flatMap((provider) => provider.windowList.map((window) => collect(provider, window)))
    .filter((message): message is AlertMessage => message !== null);

/**
 * 找出用量達到門檻、且這個重置週期還沒通知過的額度
 * @param snapshot - 最新的用量結果
 * @param threshold - 提醒門檻（百分比）
 * @param notifiedKeySet - 已通知過的鍵，函式不會修改它
 * @returns 要發出的通知
 */
export const collectUsageAlertList = (
  snapshot: QuotaSnapshot,
  threshold: number,
  notifiedKeySet: ReadonlySet<string>,
): AlertMessage[] =>
  forEachLiveWindow(snapshot, (provider, window) => {
    if (window.usedPercent === null || window.usedPercent < threshold) return null;
    const key = `usage:${provider.id}:${window.id}:${window.resetsAt ?? 'unknown'}`;
    if (notifiedKeySet.has(key)) return null;
    const name = PROVIDER_META[provider.id].name;
    return {
      key,
      title: `${name} 額度已用 ${window.usedPercent}%`,
      body: `${window.label}已達提醒門檻 ${threshold}%。`,
    };
  });

/**
 * 找出即將重置或剛重置、且還沒通知過的額度
 * @param snapshot - 最新的用量結果
 * @param reminder - 使用者選擇的重置提醒方式
 * @param now - 目前時間
 * @param notifiedKeySet - 已通知過的鍵，函式不會修改它
 * @returns 要發出的通知
 */
export const collectResetAlertList = (
  snapshot: QuotaSnapshot,
  reminder: ResetReminder,
  now: Date,
  notifiedKeySet: ReadonlySet<string>,
): AlertMessage[] => {
  if (reminder === ResetReminder.Off) return [];

  return forEachLiveWindow(snapshot, (provider, window) => {
    if (window.resetsAt === null) return null;
    const msUntilReset = new Date(window.resetsAt).getTime() - now.getTime();
    const name = PROVIDER_META[provider.id].name;

    if (reminder === ResetReminder.Before15Minutes) {
      if (msUntilReset <= 0 || msUntilReset > REMIND_BEFORE_MS) return null;
      const key = `soon:${provider.id}:${window.id}:${window.resetsAt}`;
      if (notifiedKeySet.has(key)) return null;
      return { key, title: `${name} 額度即將重置`, body: `${window.label}約 ${Math.ceil(msUntilReset / MINUTE_MS)} 分鐘後重置。` };
    }

    if (msUntilReset > 0 || msUntilReset < -RESET_GRACE_MS) return null;
    const key = `reset:${provider.id}:${window.id}:${window.resetsAt}`;
    if (notifiedKeySet.has(key)) return null;
    return { key, title: `${name} 額度已重置`, body: `${window.label}已重新計算。` };
  });
};
