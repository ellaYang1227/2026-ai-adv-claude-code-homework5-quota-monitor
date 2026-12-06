import { access } from 'node:fs/promises';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { ProviderId, ProviderStatus } from '@shared/types/models/quota.model';
import { findExecutable, runCommand } from '../lib/command-runner';
import { AgyUsageState, classifyAgyUsage, toAgyErrorMessage } from '../utils/parse-antigravity-output';
import { createSnapshot, toErrorMessage } from './create-snapshot';
import type { QuotaProvider } from './provider.types';

const IDE_SOURCE = 'antigravity ide';
const CLI_SOURCE = 'agy usage';
const USAGE_TIMEOUT_MS = 15_000;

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

/** 只有 IDE（沒有 agy CLI）時是否已安裝：IDE 安裝路徑，或 IDE 的命令列啟動器 antigravity */
const detectIdeInstalled = async (): Promise<boolean> => {
  const pathList = INSTALL_PATH_LIST[process.platform] ?? [];
  const existList = await Promise.all(pathList.map(pathExists));
  if (existList.some(Boolean)) return true;
  return (await findExecutable('antigravity')) !== null;
};

/**
 * Antigravity：以 Antigravity CLI 的 `agy usage --json` 判斷登入狀態
 * @remarks
 * - `agy usage` 只查詢帳號額度，不會開啟 AI 對話
 * - 已登入時的輸出格式尚未取得，因此已登入也先顯示官方規則
 * - 只裝 IDE、沒有 agy 時無法判斷登入狀態，只顯示官方規則
 */
export const antigravityProvider: QuotaProvider = {
  id: ProviderId.Antigravity,

  isInstalled: async () => (await findExecutable('agy')) !== null || detectIdeInstalled(),

  check: async () => {
    const executable = await findExecutable('agy');

    if (executable === null) {
      if (!(await detectIdeInstalled())) return createSnapshot(ProviderId.Antigravity, ProviderStatus.NotFound, { source: IDE_SOURCE });
      return createSnapshot(ProviderId.Antigravity, ProviderStatus.Offline, {
        source: IDE_SOURCE,
        errorMessage: '只偵測到 Antigravity IDE。安裝 Antigravity CLI（agy）後才能判斷登入狀態；目前只顯示官方額度規則。',
      });
    }

    try {
      const result = await runCommand(executable, ['usage', '--json'], { timeoutMs: USAGE_TIMEOUT_MS });
      const state = classifyAgyUsage(result);
      if (state === AgyUsageState.SignedOut) return createSnapshot(ProviderId.Antigravity, ProviderStatus.SignedOut, { source: CLI_SOURCE });

      return createSnapshot(ProviderId.Antigravity, ProviderStatus.Offline, {
        source: CLI_SOURCE,
        errorMessage: state === AgyUsageState.SignedIn
          ? '已登入。尚未支援解析 Antigravity 用量，目前只顯示官方額度規則；可在終端機執行 agy usage 查看。'
          : `無法讀取 Antigravity 用量：${toAgyErrorMessage(result) ?? `agy 結束代碼 ${result.exitCode}`}`,
      });
    } catch (error) {
      return createSnapshot(ProviderId.Antigravity, ProviderStatus.Offline, { source: CLI_SOURCE, errorMessage: toErrorMessage(error) });
    }
  },
};
