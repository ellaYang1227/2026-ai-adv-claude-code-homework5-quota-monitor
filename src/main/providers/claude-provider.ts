import { ProviderId, ProviderStatus } from '@shared/types/models/quota.model';
import { findExecutable, runCommand } from '../lib/command-runner';
import type { CommandResult } from '../lib/command-runner';
import { formatPlanName } from '../utils/format-plan-name';
import { parseClaudeAuth, parseClaudeUsage, toClaudeQuotaWindowList } from '../utils/parse-claude-output';
import { createSnapshot, toErrorMessage } from './create-snapshot';
import type { QuotaProvider } from './provider.types';

const SOURCE = 'claude /usage';
const USAGE_TIMEOUT_MS = 30_000;

/**
 * 執行 `claude -p "/usage"`
 * @remarks 加上 `--no-session-persistence`，否則每次同步都會在 ~/.claude/projects 留下一筆對話紀錄；
 * 舊版 CLI 不認得這個參數時改用原本的寫法
 */
const readUsage = async (executable: string): Promise<CommandResult> => {
  const result = await runCommand(executable, ['-p', '--no-session-persistence', '/usage'], { timeoutMs: USAGE_TIMEOUT_MS });
  const isFlagUnsupported = result.exitCode !== 0 && /unknown option|no-session-persistence/i.test(result.stderr);
  return isFlagUnsupported ? runCommand(executable, ['-p', '/usage'], { timeoutMs: USAGE_TIMEOUT_MS }) : result;
};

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
      const usageResult = await readUsage(executable);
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
