import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { app, BrowserWindow, nativeTheme, screen, shell } from 'electron';
import type { Rectangle } from 'electron';
import { EXTERNAL_LINK_URL_LIST } from '@shared/constants/APP_LINKS';
import { EXTERNAL_LINK_HOST_LIST } from '@shared/constants/QUOTA_RULES';

type RendererRoute = 'dashboard' | 'tray';

const TRAY_WIDTH = 380;
const TRAY_MIN_HEIGHT = 240;
const TRAY_MAX_HEIGHT = 820;
const SCREEN_MARGIN = 8;
/** 點系統匣圖示時，面板會先因失焦而隱藏；這段時間內的點擊視為「關閉」而不是「重新開啟」 */
const BLUR_TOGGLE_GUARD_MS = 250;

const BACKGROUND_COLOR = {
  dashboard: { dark: '#07090D', light: '#EEF1F5' },
  tray: { dark: '#0E1117', light: '#FFFFFF' },
} as const;

export interface WindowManager {
  showDashboard: () => void
  hideDashboard: () => void
  toggleTray: (trayBounds: Rectangle) => void
  resizeTray: (height: number) => void
  /** 傳送訊息給所有視窗 */
  broadcast: (channel: string, payload: unknown) => void
  /** 依目前外觀模式更新視窗底色（避免切換時閃白） */
  refreshBackground: () => void
}

interface WindowManagerOptions {
  preloadPath: string
  iconPath: string
  isQuitting: () => boolean
  /** 儀表板第一次被關閉（縮到系統匣）時呼叫 */
  onDashboardHidden: () => void
}

/**
 * 判斷網址是否可以用外部瀏覽器開啟（只允許 https 的官方說明網域，以及個別列出的完整網址）
 * @param url - 要開啟的網址
 * @returns 是否允許
 */
export const isAllowedExternalUrl = (url: string): boolean => {
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== 'https:') return false;
    return EXTERNAL_LINK_HOST_LIST.includes(parsed.hostname) || EXTERNAL_LINK_URL_LIST.includes(parsed.href);
  } catch (_error) {
    return false;
  }
};

const getBackgroundColor = (route: RendererRoute): string =>
  BACKGROUND_COLOR[route][nativeTheme.shouldUseDarkColors ? 'dark' : 'light'];

/** 開發伺服器網址；安裝版一律不使用，避免被環境變數導向其他網址 */
const getDevServerUrl = (): string | null => {
  const devServerUrl = process.env.ELECTRON_RENDERER_URL;
  return !app.isPackaged && devServerUrl ? devServerUrl : null;
};

const getRendererFilePath = (): string => join(__dirname, '../renderer/index.html');

/**
 * 判斷網址是否為程式自己的畫面（用於導覽限制與 IPC 來源驗證）
 * @param url - 要檢查的網址
 * @returns 開發模式只允許開發伺服器；安裝版只允許打包內的 index.html（忽略 #/ 路由）
 */
export const isAppPageUrl = (url: string): boolean => {
  try {
    const parsed = new URL(url);
    const devServerUrl = getDevServerUrl();
    if (devServerUrl !== null) return parsed.origin === new URL(devServerUrl).origin;
    parsed.hash = '';
    const appPageHref = pathToFileURL(getRendererFilePath()).href;
    // Windows 路徑不分大小寫
    return process.platform === 'win32'
      ? parsed.href.toLowerCase() === appPageHref.toLowerCase()
      : parsed.href === appPageHref;
  } catch (_error) {
    return false;
  }
};

const loadRoute = (window: BrowserWindow, route: RendererRoute) => {
  const devServerUrl = getDevServerUrl();
  if (devServerUrl !== null) {
    window.loadURL(`${devServerUrl}#/${route}`);
  } else {
    window.loadFile(getRendererFilePath(), { hash: `/${route}` });
  }
};

/** 畫面內的連結一律不在 App 內開啟，只把白名單網址交給預設瀏覽器 */
const guardNavigation = (window: BrowserWindow) => {
  window.webContents.setWindowOpenHandler(({ url }) => {
    if (isAllowedExternalUrl(url)) shell.openExternal(url);
    return { action: 'deny' };
  });
  window.webContents.on('will-navigate', (event, url) => {
    if (isAppPageUrl(url)) return;
    event.preventDefault();
    if (isAllowedExternalUrl(url)) shell.openExternal(url);
  });
};

/**
 * 建立儀表板與系統匣面板的視窗管理
 * @param options - 視窗設定與事件
 * @returns 視窗操作介面
 */
export const createWindowManager = (options: WindowManagerOptions): WindowManager => {
  let dashboardWindow: BrowserWindow | null = null;
  let trayWindow: BrowserWindow | null = null;
  let trayHiddenAt = 0;
  let lastTrayBounds: Rectangle | null = null;

  const webPreferences = {
    preload: options.preloadPath,
    contextIsolation: true,
    nodeIntegration: false,
    sandbox: true,
  };

  const createDashboardWindow = (): BrowserWindow => {
    const window = new BrowserWindow({
      width: 1280,
      height: 860,
      minWidth: 720,
      minHeight: 560,
      show: false,
      title: 'AI 額度監控',
      icon: options.iconPath,
      autoHideMenuBar: true,
      backgroundColor: getBackgroundColor('dashboard'),
      webPreferences,
    });
    guardNavigation(window);
    window.on('close', (event) => {
      if (options.isQuitting()) return;
      // 按 ✕ 只隱藏，程式繼續在系統匣監控
      event.preventDefault();
      window.hide();
      options.onDashboardHidden();
    });
    window.once('ready-to-show', () => window.show());
    loadRoute(window, 'dashboard');
    return window;
  };

  const createTrayWindow = (): BrowserWindow => {
    const window = new BrowserWindow({
      width: TRAY_WIDTH,
      height: 640,
      show: false,
      frame: false,
      resizable: false,
      movable: false,
      minimizable: false,
      maximizable: false,
      fullscreenable: false,
      skipTaskbar: true,
      alwaysOnTop: true,
      backgroundColor: getBackgroundColor('tray'),
      webPreferences,
    });
    guardNavigation(window);
    window.on('blur', () => {
      window.hide();
      trayHiddenAt = Date.now();
    });
    loadRoute(window, 'tray');
    return window;
  };

  const positionTrayWindow = (window: BrowserWindow, trayBounds: Rectangle | null) => {
    const display = trayBounds ? screen.getDisplayMatching(trayBounds) : screen.getPrimaryDisplay();
    const { workArea } = display;
    const [width, height] = window.getSize();
    const anchorX = trayBounds && trayBounds.width > 0 ? trayBounds.x + trayBounds.width / 2 : workArea.x + workArea.width;
    const isTaskbarOnTop = trayBounds !== null && trayBounds.height > 0 && trayBounds.y < workArea.y + workArea.height / 2;

    const x = Math.min(Math.max(Math.round(anchorX - width / 2), workArea.x + SCREEN_MARGIN), workArea.x + workArea.width - width - SCREEN_MARGIN);
    const y = isTaskbarOnTop ? workArea.y + SCREEN_MARGIN : workArea.y + workArea.height - height - SCREEN_MARGIN;
    window.setPosition(x, y, false);
  };

  return {
    showDashboard: () => {
      if (dashboardWindow === null || dashboardWindow.isDestroyed()) {
        dashboardWindow = createDashboardWindow();
        return;
      }
      if (dashboardWindow.isMinimized()) dashboardWindow.restore();
      dashboardWindow.show();
      dashboardWindow.focus();
    },

    hideDashboard: () => {
      if (dashboardWindow === null || dashboardWindow.isDestroyed()) return;
      dashboardWindow.hide();
      options.onDashboardHidden();
    },

    toggleTray: (trayBounds) => {
      lastTrayBounds = trayBounds;
      if (trayWindow === null || trayWindow.isDestroyed()) trayWindow = createTrayWindow();
      if (trayWindow.isVisible() || Date.now() - trayHiddenAt < BLUR_TOGGLE_GUARD_MS) {
        trayWindow.hide();
        return;
      }
      positionTrayWindow(trayWindow, trayBounds);
      trayWindow.show();
      trayWindow.focus();
    },

    resizeTray: (height) => {
      if (trayWindow === null || trayWindow.isDestroyed() || !Number.isFinite(height)) return;
      const clampedHeight = Math.min(Math.max(Math.round(height), TRAY_MIN_HEIGHT), TRAY_MAX_HEIGHT);
      if (trayWindow.getContentSize()[1] === clampedHeight) return;
      // Windows 會忽略不可調整大小視窗的 setSize，先暫時開放調整再改回
      trayWindow.setResizable(true);
      trayWindow.setContentSize(TRAY_WIDTH, clampedHeight, false);
      trayWindow.setResizable(false);
      positionTrayWindow(trayWindow, lastTrayBounds);
    },

    broadcast: (channel, payload) => {
      [dashboardWindow, trayWindow].forEach((window) => {
        if (window !== null && !window.isDestroyed()) window.webContents.send(channel, payload);
      });
    },

    refreshBackground: () => {
      dashboardWindow?.setBackgroundColor(getBackgroundColor('dashboard'));
      trayWindow?.setBackgroundColor(getBackgroundColor('tray'));
    },
  };
};
