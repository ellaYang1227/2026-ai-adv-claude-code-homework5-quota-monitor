import { ipcMain, shell } from 'electron';
import { IpcChannel } from '@shared/types/api/ipc.types';
import type { AppSettings } from '@shared/types/models/settings.model';
import type { QuotaService } from '../services/quota-service';
import type { SettingsStore } from '../services/settings-store';
import { isAllowedExternalUrl } from '../windows/window-manager';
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

/**
 * 註冊畫面可呼叫的 IPC；畫面送來的資料一律視為不可信，驗證後才使用
 * @param dependencies - 主程序服務
 */
export const registerIpc = (dependencies: IpcDependencies) => {
  const { quotaService, settingsStore, windowManager } = dependencies;

  ipcMain.handle(IpcChannel.GetSnapshot, () => quotaService.getSnapshot());
  ipcMain.handle(IpcChannel.Sync, () => quotaService.sync());
  ipcMain.handle(IpcChannel.GetSettings, () => settingsStore.get());

  ipcMain.handle(IpcChannel.UpdateSettings, async (_event, patch: unknown) => {
    if (!isRecord(patch)) return settingsStore.get();
    const previous = settingsStore.get();
    // sanitizeSettings 會在 store 內驗證每個欄位，不合法的值會被丟棄
    const next = await settingsStore.update(patch as Partial<AppSettings>);
    dependencies.onSettingsChanged(previous, next);
    windowManager.broadcast(IpcChannel.SettingsUpdated, next);
    return next;
  });

  ipcMain.on(IpcChannel.OpenDashboard, () => windowManager.showDashboard());
  ipcMain.on(IpcChannel.HideDashboard, () => windowManager.hideDashboard());
  ipcMain.on(IpcChannel.ResizeTray, (_event, height: unknown) => {
    if (typeof height === 'number') windowManager.resizeTray(height);
  });
  ipcMain.on(IpcChannel.OpenExternal, (_event, url: unknown) => {
    if (typeof url === 'string' && isAllowedExternalUrl(url)) shell.openExternal(url);
  });
};
