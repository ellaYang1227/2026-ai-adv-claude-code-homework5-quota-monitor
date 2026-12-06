import { app, ipcMain, shell } from 'electron';
import type { IpcMainEvent, IpcMainInvokeEvent } from 'electron';
import { IpcChannel } from '@shared/types/api/ipc.types';
import type { AppSettings } from '@shared/types/models/settings.model';
import type { QuotaService } from '../services/quota-service';
import type { SettingsStore } from '../services/settings-store';
import { isAllowedExternalUrl, isAppPageUrl } from '../windows/window-manager';
import type { WindowManager } from '../windows/window-manager';

interface IpcDependencies {
  quotaService: QuotaService
  settingsStore: SettingsStore
  windowManager: WindowManager
  /** 設定更新後套用到程式（外觀、同步排程等） */
  onSettingsChanged: (previous: AppSettings, next: AppSettings) => void
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/** 只接受來自程式自己畫面的 IPC（Electron 安全檢查清單：驗證訊息來源） */
const isTrustedSender = (event: IpcMainEvent | IpcMainInvokeEvent): boolean => {
  const senderUrl = event.senderFrame?.url;
  return senderUrl !== undefined && isAppPageUrl(senderUrl);
};

/** 註冊需要回傳值的 IPC；來源不明時拒絕 */
const handleTrusted = (channel: IpcChannel, handler: (payload: unknown) => unknown) => {
  ipcMain.handle(channel, (event, payload: unknown) => {
    if (!isTrustedSender(event)) throw new Error('拒絕來源不明的請求');
    return handler(payload);
  });
};

/** 註冊單向通知的 IPC；來源不明時忽略 */
const onTrusted = (channel: IpcChannel, listener: (payload: unknown) => void) => {
  ipcMain.on(channel, (event, payload: unknown) => {
    if (isTrustedSender(event)) listener(payload);
  });
};

/**
 * 註冊畫面可呼叫的 IPC；先驗證來源，畫面送來的資料也一律視為不可信，驗證後才使用
 * @param dependencies - 主程序服務
 */
export const registerIpc = (dependencies: IpcDependencies) => {
  const { quotaService, settingsStore, windowManager } = dependencies;

  handleTrusted(IpcChannel.GetSnapshot, () => quotaService.getSnapshot());
  handleTrusted(IpcChannel.Sync, () => quotaService.sync());
  handleTrusted(IpcChannel.GetSettings, () => settingsStore.get());
  handleTrusted(IpcChannel.GetAppVersion, () => app.getVersion());

  handleTrusted(IpcChannel.UpdateSettings, async (patch) => {
    if (!isRecord(patch)) return settingsStore.get();
    const previous = settingsStore.get();
    // sanitizeSettings 會在 store 內驗證每個欄位，不合法的值會被丟棄
    const next = await settingsStore.update(patch as Partial<AppSettings>);
    dependencies.onSettingsChanged(previous, next);
    windowManager.broadcast(IpcChannel.SettingsUpdated, next);
    return next;
  });

  onTrusted(IpcChannel.OpenDashboard, () => windowManager.showDashboard());
  onTrusted(IpcChannel.HideDashboard, () => windowManager.hideDashboard());
  onTrusted(IpcChannel.ResizeTray, (height) => {
    if (typeof height === 'number') windowManager.resizeTray(height);
  });
  onTrusted(IpcChannel.OpenExternal, (url) => {
    if (typeof url === 'string' && isAllowedExternalUrl(url)) shell.openExternal(url);
  });
};
