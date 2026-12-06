import { ProviderId, ProviderStatus } from '@shared/types/models/quota.model';
import { findExecutable, runCommand } from '../lib/command-runner';
import { formatPlanName } from '../utils/format-plan-name';
import { parseClaudeAuth, parseClaudeUsage, toClaudeQuotaWindowList } from '../utils/parse-claude-output';
import { createSnapshot, toErrorMessage } from './create-snapshot';
import type { QuotaProvider } from './provider.types';

const SOURCE = 'claude /usage';

/**
 * Claude：用 `claude auth status` 判斷登入與方案，用 `claude -p "/usage"` 讀用量
 * （可行性測試確認這兩個指令不耗用額度，約 1.5 秒完成）
 */
export const claudeProvider: QuotaProvider = {
  id: ProviderId.Claude,

  isInstalled: async () => (await findExecutable('claude')) !== null,

  check: async (now) => {
    const executable = await findExecutable('claude');
    if (executable === null) return createSnapshot(ProviderId.Claude, ProviderStatus.NotFound, { source: SOURCE });

    try {
      const authResult = await runCommand(executable, ['auth', 'status'], { timeoutMs: 15_000 });
      const authInfo = parseClaudeAuth(authResult.stdout);
      if (!authInfo.isLoggedIn) return createSnapshot(ProviderId.Claude, ProviderStatus.SignedOut, { source: SOURCE });

      const plan = formatPlanName(authInfo.planTier);
      const usageResult = await runCommand(executable, ['-p', '/usage'], { timeoutMs: 30_000 });
      const windowList = toClaudeQuotaWindowList(parseClaudeUsage(usageResult.stdout), now);

      if (windowList.length === 0) {
        return createSnapshot(ProviderId.Claude, ProviderStatus.Offline, {
          plan,
          source: SOURCE,
          errorMessage: '無法解析 /usage 的輸出，Claude Code 可能改了顯示格式。',
        });
      }

      return createSnapshot(ProviderId.Claude, ProviderStatus.Live, { plan, source: SOURCE, windowList });
    } catch (error) {
      return createSnapshot(ProviderId.Claude, ProviderStatus.Offline, { source: SOURCE, errorMessage: toErrorMessage(error) });
    }
  },
};
