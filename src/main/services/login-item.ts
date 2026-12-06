import { app } from 'electron';

/** 開機自動啟動時帶入的參數，用來判斷要不要直接縮在系統匣 */
const HIDDEN_LAUNCH_ARG = '--hidden';

/**
 * 套用開機自動啟動設定
 * @param isEnabled - 是否在登入系統時啟動
 * @remarks 開發模式不註冊，否則會把 electron.exe 本身設成開機啟動
 */
export const applyLaunchAtLogin = (isEnabled: boolean) => {
  if (!app.isPackaged) return;
  app.setLoginItemSettings({ openAtLogin: isEnabled, args: [HIDDEN_LAUNCH_ARG] });
};

/**
 * 讀取系統目前的開機啟動狀態（使用者可能在工作管理員或系統設定中關掉）
 * @returns 是否開機啟動；開發模式無法判斷，回傳 null
 */
export const readLaunchAtLogin = (): boolean | null => {
  if (!app.isPackaged) return null;
  return app.getLoginItemSettings({ args: [HIDDEN_LAUNCH_ARG] }).openAtLogin;
};

/**
 * 是否由開機自動啟動（此時不開儀表板，只常駐系統匣）
 * @returns Windows 依啟動參數判斷；macOS 依系統回報判斷
 */
export const isLaunchedAtLogin = (): boolean =>
  process.argv.includes(HIDDEN_LAUNCH_ARG)
  || (process.platform === 'darwin' && app.getLoginItemSettings().wasOpenedAtLogin === true);
