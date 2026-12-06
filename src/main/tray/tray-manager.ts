import { Menu, nativeImage, Tray } from 'electron';
import { PROVIDER_META } from '@shared/constants/PROVIDER_META';
import { ProviderStatus } from '@shared/types/models/quota.model';
import type { QuotaSnapshot } from '@shared/types/models/quota.model';
import type { Rectangle } from 'electron';

export interface TrayManager {
  /** 依最新用量更新滑鼠停留時的提示文字 */
  updateTooltip: (snapshot: QuotaSnapshot) => void
  /** 新版已下載時，在右鍵選單加上「重新啟動以更新」 */
  showUpdateReady: (version: string) => void
}

interface TrayManagerOptions {
  /** 圖示路徑；macOS 請傳 Template 圖（會跟著選單列深淺色變化） */
  iconPath: string
  isTemplateIcon: boolean
  onToggle: (trayBounds: Rectangle) => void
  onOpenDashboard: () => void
  onSync: () => void
  onQuit: () => void
  onInstallUpdate: () => void
  /** 目前版本，顯示在右鍵選單最下方 */
  version: string
}

const APP_NAME = 'AI 額度監控';

/**
 * 找出用量最高的額度，組成提示文字
 * @param snapshot - 最新用量
 * @returns 例如「AI 額度監控\n最需注意：Claude 5 小時工作階段 62%」
 */
export const buildTooltipText = (snapshot: QuotaSnapshot): string => {
  const topWindow = snapshot.providerList
    .filter((provider) => provider.status === ProviderStatus.Live)
    .flatMap((provider) => provider.windowList.map((window) => ({ provider, window })))
    .filter(({ window }) => window.usedPercent !== null)
    .sort((a, b) => (b.window.usedPercent ?? 0) - (a.window.usedPercent ?? 0))[0];

  if (topWindow === undefined) return APP_NAME;
  const { provider, window } = topWindow;
  return `${APP_NAME}\n最需注意：${PROVIDER_META[provider.id].name} ${window.label} ${window.usedPercent}%`;
};

/**
 * 建立系統匣圖示：左鍵開關快速檢視面板，右鍵顯示選單
 * @param options - 圖示與各項操作
 * @returns 系統匣操作介面
 */
export const createTrayManager = (options: TrayManagerOptions): TrayManager => {
  const icon = nativeImage.createFromPath(options.iconPath);
  if (options.isTemplateIcon) icon.setTemplateImage(true);

  const tray = new Tray(icon);
  tray.setToolTip(APP_NAME);

  let readyVersion: string | null = null;

  const buildContextMenu = () =>
    Menu.buildFromTemplate([
      { label: '開啟儀表板', click: options.onOpenDashboard },
      { label: '立即同步', click: options.onSync },
      { type: 'separator' },
      ...(readyVersion === null ? [] : [{ label: `重新啟動以更新到 ${readyVersion}`, click: options.onInstallUpdate }, { type: 'separator' as const }]),
      { label: '結束程式', click: options.onQuit },
      { type: 'separator' },
      { label: `版本 ${options.version}`, enabled: false },
    ]);
  let contextMenu = buildContextMenu();

  tray.on('click', (_event, bounds) => options.onToggle(bounds));
  tray.on('double-click', options.onOpenDashboard);
  tray.on('right-click', () => tray.popUpContextMenu(contextMenu));

  return {
    updateTooltip: (snapshot) => tray.setToolTip(buildTooltipText(snapshot)),
    showUpdateReady: (version) => {
      readyVersion = version;
      contextMenu = buildContextMenu();
    },
  };
};
