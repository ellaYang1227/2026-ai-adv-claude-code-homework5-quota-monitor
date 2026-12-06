import { app, shell } from 'electron';
import electronUpdater from 'electron-updater';

const CHECK_INTERVAL_MS = 6 * 60 * 60 * 1000;
/** 啟動後稍等再檢查，避免和第一次同步用量搶資源 */
const FIRST_CHECK_DELAY_MS = 30 * 1000;
const RELEASE_PAGE_URL = 'https://github.com/ellaYang1227/2026-ai-adv-claude-code-homework5-quota-monitor/releases/latest';
/**
 * macOS 沒有 Apple Developer ID 簽章時，系統不允許自動安裝更新
 * 因此 macOS 只檢查並通知，由使用者到下載頁手動安裝
 */
const CAN_AUTO_INSTALL = process.platform === 'win32';

export interface UpdateNotice {
  title: string
  body: string
  /** 點通知時的動作；沒有代表只顯示 */
  onClick?: () => void
}

interface UpdateServiceOptions {
  isEnabled: () => boolean
  notify: (notice: UpdateNotice) => void
  /** 新版已下載完成，可以重新啟動安裝（只有 Windows） */
  onUpdateReady: (version: string) => void
}

export interface UpdateService {
  /** 開始定期檢查；開發模式不會執行 */
  start: () => void
  /** 立即結束並安裝已下載的新版 */
  quitAndInstall: () => void
}

/**
 * 建立自動更新服務：從 GitHub Releases 檢查新版本
 * @param options - 是否啟用、通知方式與新版就緒時的處理
 * @returns 更新服務
 */
export const createUpdateService = (options: UpdateServiceOptions): UpdateService => {
  const { autoUpdater } = electronUpdater;
  autoUpdater.autoDownload = CAN_AUTO_INSTALL;
  autoUpdater.autoInstallOnAppQuit = CAN_AUTO_INSTALL;
  // 預設的 logger 會把每次檢查都印出來，只保留錯誤
  autoUpdater.logger = null;

  /** 同一個版本只通知一次，避免每 6 小時重複打擾 */
  let notifiedVersion: string | null = null;

  autoUpdater.on('update-available', (info) => {
    if (CAN_AUTO_INSTALL || notifiedVersion === info.version) return;
    notifiedVersion = info.version;
    options.notify({
      title: `AI 額度監控有新版本 ${info.version}`,
      body: '點這裡開啟下載頁，下載後覆蓋安裝即可，設定會保留。',
      onClick: () => shell.openExternal(RELEASE_PAGE_URL),
    });
  });

  autoUpdater.on('update-downloaded', (info) => {
    options.onUpdateReady(info.version);
    if (notifiedVersion === info.version) return;
    notifiedVersion = info.version;
    options.notify({
      title: `AI 額度監控新版本 ${info.version} 已下載`,
      body: '結束程式時會自動安裝；也可以在系統匣選單選「重新啟動以更新」。',
    });
  });

  // 檢查失敗（離線、GitHub 無法連線、尚無發布版本）不打擾使用者，下次再試
  autoUpdater.on('error', (error) => {
    console.error('[update] 檢查更新失敗：', error.message);
  });

  const check = () => {
    if (!options.isEnabled()) return;
    // 失敗時 autoUpdater 也會發出 error 事件並在上面記錄，這裡只避免未處理的 Promise
    autoUpdater.checkForUpdates().catch(() => undefined);
  };

  return {
    start: () => {
      if (!app.isPackaged) return;
      setTimeout(check, FIRST_CHECK_DELAY_MS);
      setInterval(check, CHECK_INTERVAL_MS);
    },
    quitAndInstall: () => autoUpdater.quitAndInstall(),
  };
};
