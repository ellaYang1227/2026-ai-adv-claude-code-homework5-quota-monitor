import type { QuotaSnapshot } from '@shared/types/models/quota.model';
import type { AppSettings } from '@shared/types/models/settings.model';
import { collectResetAlertList, collectUsageAlertList } from '../utils/collect-alerts';
import type { AlertMessage } from '../utils/collect-alerts';

export interface AlertService {
  /** 檢查用量門檻與重置提醒，發出尚未發過的通知 */
  check: (snapshot: QuotaSnapshot, settings: AppSettings, now: Date) => void
}

/**
 * 建立提醒服務；同一個額度在同一個重置週期只通知一次
 * @param notify - 實際發出系統通知的函式
 * @returns 提醒服務
 */
export const createAlertService = (notify: (message: AlertMessage) => void): AlertService => {
  const notifiedKeySet = new Set<string>();

  return {
    check: (snapshot, settings, now) => {
      const messageList = [
        ...collectUsageAlertList(snapshot, settings.alertThreshold, notifiedKeySet),
        ...collectResetAlertList(snapshot, settings.resetReminder, now, notifiedKeySet),
      ];
      messageList.forEach((message) => {
        notifiedKeySet.add(message.key);
        notify(message);
      });
    },
  };
};
