import { access } from 'node:fs/promises';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { ProviderId, ProviderStatus } from '@shared/types/models/quota.model';
import { findExecutable } from '../lib/command-runner';
import { createSnapshot } from './create-snapshot';
import type { QuotaProvider } from './provider.types';

const SOURCE = 'antigravity ide';

const INSTALL_PATH_LIST: Partial<Record<NodeJS.Platform, string[]>> = {
  win32: [join(process.env.LOCALAPPDATA ?? join(homedir(), 'AppData', 'Local'), 'Programs', 'Antigravity', 'Antigravity.exe')],
  darwin: ['/Applications/Antigravity.app', join(homedir(), 'Applications', 'Antigravity.app')],
  linux: ['/usr/share/antigravity', '/opt/Antigravity'],
};

const EXECUTABLE_NAME_LIST = ['antigravity', 'agy'];

const pathExists = async (path: string): Promise<boolean> => {
  try {
    await access(path);
    return true;
  } catch (_error) {
    return false;
  }
};

const detectInstalled = async (): Promise<boolean> => {
  const pathList = INSTALL_PATH_LIST[process.platform] ?? [];
  const existList = await Promise.all(pathList.map(pathExists));
  if (existList.some(Boolean)) return true;
  // IDE 的命令列啟動器是 antigravity，獨立安裝的 Antigravity CLI 是 agy，任一個存在就算已安裝
  const executableList = await Promise.all(EXECUTABLE_NAME_LIST.map(findExecutable));
  return executableList.some((executable) => executable !== null);
};

/**
 * Antigravity：目前只偵測是否安裝（IDE 或 agy CLI）
 * @remarks agy 有互動模式的 /usage，但能否非互動讀取與輸出格式尚未實測，已安裝時一律顯示官方規則
 */
export const antigravityProvider: QuotaProvider = {
  id: ProviderId.Antigravity,

  isInstalled: detectInstalled,

  check: async () => {
    if (!(await detectInstalled())) return createSnapshot(ProviderId.Antigravity, ProviderStatus.NotFound, { source: SOURCE });

    return createSnapshot(ProviderId.Antigravity, ProviderStatus.Offline, {
      source: SOURCE,
      errorMessage: '目前還不支援自動讀取 Antigravity 用量，這裡只顯示官方額度規則。要查看實際用量，請在 Antigravity CLI（agy）執行 /usage。',
    });
  },
};
