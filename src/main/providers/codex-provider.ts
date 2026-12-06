import { ProviderId, ProviderStatus } from '@shared/types/models/quota.model';
import { findExecutable, runCommand } from '../lib/command-runner';
import { createSnapshot, toErrorMessage } from './create-snapshot';
import type { QuotaProvider } from './provider.types';

const SOURCE = 'codex login status';

/**
 * Codex：目前只偵測安裝與登入狀態
 * @remarks 開發機未安裝 Codex，`/status` 能否非互動讀取尚未驗證，所以已登入時顯示「無法自動讀取」與官方規則
 */
export const codexProvider: QuotaProvider = {
  id: ProviderId.Codex,

  isInstalled: async () => (await findExecutable('codex')) !== null,

  check: async () => {
    const executable = await findExecutable('codex');
    if (executable === null) return createSnapshot(ProviderId.Codex, ProviderStatus.NotFound, { source: SOURCE });

    try {
      const result = await runCommand(executable, ['login', 'status'], { timeoutMs: 15_000 });
      const output = `${result.stdout}\n${result.stderr}`;
      const isLoggedIn = result.exitCode === 0 && /logged in/i.test(output) && !/not logged in/i.test(output);
      if (!isLoggedIn) return createSnapshot(ProviderId.Codex, ProviderStatus.SignedOut, { source: SOURCE });

      return createSnapshot(ProviderId.Codex, ProviderStatus.Offline, {
        source: SOURCE,
        errorMessage: '已登入。尚未支援解析 Codex 用量，目前只顯示官方額度規則；可在 Codex CLI 輸入 /status 查看。',
      });
    } catch (error) {
      return createSnapshot(ProviderId.Codex, ProviderStatus.Offline, { source: SOURCE, errorMessage: toErrorMessage(error) });
    }
  },
};
