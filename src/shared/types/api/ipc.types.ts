import type { QuotaSnapshot } from '../models/quota.model';
import type { AppSettings } from '../models/settings.model';

/** 主程序與畫面之間的 IPC 頻道 */
export const IpcChannel = {
  GetSnapshot: 'quota:get-snapshot',
  Sync: 'quota:sync',
  SnapshotUpdated: 'quota:snapshot-updated',
  GetSettings: 'settings:get',
  UpdateSettings: 'settings:update',
  SettingsUpdated: 'settings:updated',
  OpenDashboard: 'window:open-dashboard',
  HideDashboard: 'window:hide-dashboard',
  ResizeTray: 'window:resize-tray',
  OpenExternal: 'shell:open-external',
  GetAppVersion: 'app:get-version',
} as const;
export type IpcChannel = (typeof IpcChannel)[keyof typeof IpcChannel];

/** 取消訂閱 */
export type Unsubscribe = () => void;

/** preload 提供給畫面使用的 API（window.quotaApi） */
export interface QuotaApi {
  /** 作業系統（依平台顯示不同說明，例如 macOS 只能通知更新） */
  platform: 'win32' | 'darwin' | 'linux' | (string & {})
  getSnapshot: () => Promise<QuotaSnapshot>
  /** 立即同步所有啟用中的工具，完成後回傳最新結果 */
  sync: () => Promise<QuotaSnapshot>
  onSnapshotUpdated: (listener: (snapshot: QuotaSnapshot) => void) => Unsubscribe
  getSettings: () => Promise<AppSettings>
  /** 更新部分設定，回傳更新後的完整設定 */
  updateSettings: (patch: Partial<AppSettings>) => Promise<AppSettings>
  onSettingsUpdated: (listener: (settings: AppSettings) => void) => Unsubscribe
  openDashboard: () => void
  /** 隱藏儀表板視窗，程式繼續在系統匣執行 */
  hideDashboard: () => void
  /** 依內容高度調整系統匣面板 */
  resizeTray: (height: number) => void
  /** 用預設瀏覽器開啟官方說明連結（只允許白名單網域） */
  openExternal: (url: string) => void
  /** 目前版本（來自 package.json） */
  getAppVersion: () => Promise<string>
}
