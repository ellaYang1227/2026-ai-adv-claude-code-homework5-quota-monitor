import { join } from 'node:path';
import { app, nativeTheme, Notification } from 'electron';
import { IpcChannel } from '@shared/types/api/ipc.types';
import type { QuotaSnapshot } from '@shared/types/models/quota.model';
import type { AppSettings } from '@shared/types/models/settings.model';
import { registerIpc } from './ipc/register-ipc';
import { antigravityProvider } from './providers/antigravity-provider';
import { claudeProvider } from './providers/claude-provider';
import { codexProvider } from './providers/codex-provider';
import { createAlertService } from './services/alert-service';
import { applyLaunchAtLogin, isLaunchedAtLogin, readLaunchAtLogin } from './services/login-item';
import { createQuotaService } from './services/quota-service';
import { createSettingsStore } from './services/settings-store';
import { createUpdateService } from './services/update-service';
import { createTrayManager } from './tray/tray-manager';
import type { TrayManager } from './tray/tray-manager';
import { createWindowManager } from './windows/window-manager';

const TICK_INTERVAL_MS = 30 * 1000;
const MINUTE_MS = 60 * 1000;
const IS_MAC = process.platform === 'darwin';

// 安裝版的圖示放在 asar 外（extraResources），系統通知才讀得到實體檔案
const getResourcePath = (fileName: string): string =>
  join(app.isPackaged ? process.resourcesPath : app.getAppPath(), 'resources', fileName);

/** 保留通知物件直到關閉，避免被回收後點擊事件失效 */
const activeNotificationSet = new Set<Notification>();

const showNotification = (title: string, body: string, onClick?: () => void) => {
  if (!Notification.isSupported()) return;
  const notification = new Notification({ title, body, icon: getResourcePath('app-icon.png') });
  activeNotificationSet.add(notification);
  notification.on('close', () => activeNotificationSet.delete(notification));
  notification.on('click', () => {
    activeNotificationSet.delete(notification);
    onClick?.();
  });
  notification.show();
};

/** 週期檢查：是否到了自動同步時間，或有額度已過重置時間需要重新讀取 */
const isSyncDue = (snapshot: QuotaSnapshot, settings: AppSettings, now: Date): boolean => {
  if (snapshot.isSyncing) return false;
  const lastSyncedAt = snapshot.syncedAt ? Date.parse(snapshot.syncedAt) : 0;
  const isIntervalDue = settings.syncIntervalMinutes > 0 && now.getTime() - lastSyncedAt >= settings.syncIntervalMinutes * MINUTE_MS;
  const hasPassedReset = snapshot.providerList.some((provider) =>
    provider.windowList.some((window) => {
      if (window.resetsAt === null) return false;
      const resetsAt = Date.parse(window.resetsAt);
      return resetsAt <= now.getTime() && resetsAt > lastSyncedAt;
    }),
  );
  return isIntervalDue || hasPassedReset;
};

const startApp = async () => {
  let isQuitting = false;
  let trayManager: TrayManager | null = null;

  const settingsStore = await createSettingsStore(join(app.getPath('userData'), 'settings.json'));
  nativeTheme.themeSource = settingsStore.get().themeMode;

  // 以系統實際狀態為準，使用者可能在工作管理員或系統設定中關掉開機啟動
  const osLaunchAtLogin = readLaunchAtLogin();
  if (osLaunchAtLogin !== null && osLaunchAtLogin !== settingsStore.get().isLaunchAtLogin) {
    await settingsStore.update({ isLaunchAtLogin: osLaunchAtLogin });
  }

  const alertService = createAlertService((message) => showNotification(message.title, message.body));

  const windowManager = createWindowManager({
    preloadPath: join(__dirname, '../preload/index.js'),
    iconPath: getResourcePath('app-icon.png'),
    isQuitting: () => isQuitting,
    onDashboardHidden: () => {
      if (settingsStore.get().hasShownTrayHint) return;
      showNotification('AI 額度監控仍在執行', '已縮到系統匣，點系統匣圖示即可查看用量；右鍵選單可結束程式。');
      settingsStore.update({ hasShownTrayHint: true });
    },
  });

  const quotaService = createQuotaService({
    providerList: [claudeProvider, codexProvider, antigravityProvider],
    getPausedProviderIdList: () => settingsStore.get().pausedProviderIdList,
    onUpdate: (snapshot) => {
      windowManager.broadcast(IpcChannel.SnapshotUpdated, snapshot);
      if (snapshot.isSyncing) return;
      trayManager?.updateTooltip(snapshot);
      alertService.check(snapshot, settingsStore.get(), new Date());
    },
  });

  registerIpc({
    quotaService,
    settingsStore,
    windowManager,
    onSettingsChanged: (previous, next) => {
      if (previous.themeMode !== next.themeMode) nativeTheme.themeSource = next.themeMode;
      if (previous.isLaunchAtLogin !== next.isLaunchAtLogin) applyLaunchAtLogin(next.isLaunchAtLogin);
      const isPausedListChanged = previous.pausedProviderIdList.join() !== next.pausedProviderIdList.join();
      if (isPausedListChanged) quotaService.sync();
    },
  });

  nativeTheme.on('updated', () => windowManager.refreshBackground());

  const updateService = createUpdateService({
    isEnabled: () => settingsStore.get().isAutoUpdateCheck,
    notify: (notice) => showNotification(notice.title, notice.body, notice.onClick),
    onUpdateReady: (version) => trayManager?.showUpdateReady(version),
  });

  trayManager = createTrayManager({
    iconPath: getResourcePath(IS_MAC ? 'trayTemplate.png' : 'tray-icon.png'),
    isTemplateIcon: IS_MAC,
    onToggle: (bounds) => windowManager.toggleTray(bounds),
    onOpenDashboard: () => windowManager.showDashboard(),
    onSync: () => quotaService.sync(),
    onQuit: () => app.quit(),
    onInstallUpdate: () => updateService.quitAndInstall(),
    version: app.getVersion(),
  });

  app.on('before-quit', () => {
    isQuitting = true;
  });
  app.on('second-instance', () => windowManager.showDashboard());
  app.on('activate', () => windowManager.showDashboard());

  // 開機自動啟動時只常駐系統匣，不打擾使用者
  if (!isLaunchedAtLogin()) windowManager.showDashboard();
  quotaService.sync();
  updateService.start();

  setInterval(() => {
    const now = new Date();
    const snapshot = quotaService.getSnapshot();
    const settings = settingsStore.get();
    alertService.check(snapshot, settings, now);
    if (isSyncDue(snapshot, settings, now)) quotaService.sync();
  }, TICK_INTERVAL_MS);
};

// 同時只允許一個執行個體；重複開啟時改為顯示既有的儀表板
if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  // Windows 通知需要 AppUserModelID 才會顯示正確的程式名稱
  app.setAppUserModelId('com.hexschool.quota-monitor');
  // 關掉所有視窗時不結束，程式繼續在系統匣執行
  app.on('window-all-closed', () => undefined);
  app.whenReady().then(startApp);
}
