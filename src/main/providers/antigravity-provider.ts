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
  return (await findExecutable('antigravity')) !== null;
};

/**
 * Antigravity：目前只偵測是否安裝
 * @remarks 讀取 IDE 內部額度資料尚未驗證，已安裝時一律顯示「無法自動讀取」與官方規則
 */
export const antigravityProvider: QuotaProvider = {
  id: ProviderId.Antigravity,

  isInstalled: detectInstalled,

  check: async () => {
    if (!(await detectInstalled())) return createSnapshot(ProviderId.Antigravity, ProviderStatus.NotFound, { source: SOURCE });

    return createSnapshot(ProviderId.Antigravity, ProviderStatus.Offline, {
      source: SOURCE,
      errorMessage: '無法自動讀取用量，目前只顯示官方額度規則。工具會持續嘗試讀取，成功後自動顯示。',
    });
  },
};
