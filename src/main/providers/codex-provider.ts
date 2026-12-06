import { app } from 'electron';
import { ProviderId, ProviderStatus } from '@shared/types/models/quota.model';
import { findExecutable, runCommand } from '../lib/command-runner';
import { requestJsonRpc } from '../lib/json-rpc-request';
import { parseCodexRateLimits } from '../utils/parse-codex-rate-limits';
import { createSnapshot, toErrorMessage } from './create-snapshot';
import type { QuotaProvider } from './provider.types';

const LOGIN_SOURCE = 'codex login status';
const USAGE_SOURCE = 'codex app-server';
const LOGIN_TIMEOUT_MS = 15_000;
const USAGE_TIMEOUT_MS = 20_000;
/** 只呼叫這個唯讀方法；app-server 另有會改變帳號狀態的方法，一律不使用 */
const RATE_LIMITS_METHOD = 'account/rateLimits/read';
const FALLBACK_HINT = '目前只顯示官方額度規則；可在 Codex CLI 輸入 /status 查看。';

/**
 * Codex：以 `codex login status` 判斷登入，以 `codex app-server` 的 `account/rateLimits/read` 讀用量
 * @remarks
 * - app-server 是 Codex 桌面版與 IDE 外掛使用的服務（官方標示為實驗性），只讀取額度，不送出對話、不耗用額度
 * - 讀不到時退回顯示官方規則
 */
export const codexProvider: QuotaProvider = {
  id: ProviderId.Codex,

  isInstalled: async () => (await findExecutable('codex')) !== null,

  check: async () => {
    const executable = await findExecutable('codex');
    if (executable === null) return createSnapshot(ProviderId.Codex, ProviderStatus.NotFound, { source: LOGIN_SOURCE });

    try {
      const result = await runCommand(executable, ['login', 'status'], { timeoutMs: LOGIN_TIMEOUT_MS });
      const output = `${result.stdout}\n${result.stderr}`;
      const isLoggedIn = result.exitCode === 0 && /logged in/i.test(output) && !/not logged in/i.test(output);
      if (!isLoggedIn) return createSnapshot(ProviderId.Codex, ProviderStatus.SignedOut, { source: LOGIN_SOURCE });
    } catch (error) {
      return createSnapshot(ProviderId.Codex, ProviderStatus.Offline, { source: LOGIN_SOURCE, errorMessage: toErrorMessage(error) });
    }

    try {
      const rateLimits = await requestJsonRpc(executable, ['app-server'], RATE_LIMITS_METHOD, {
        timeoutMs: USAGE_TIMEOUT_MS,
        clientName: 'ai-quota-monitor',
        clientVersion: app.getVersion(),
      });
      const { plan, windowList } = parseCodexRateLimits(rateLimits);
      if (windowList.length === 0) {
        return createSnapshot(ProviderId.Codex, ProviderStatus.Offline, {
          plan,
          source: USAGE_SOURCE,
          errorMessage: `已登入，但無法解析 Codex 用量，Codex CLI 可能改了格式；${FALLBACK_HINT}`,
        });
      }
      return createSnapshot(ProviderId.Codex, ProviderStatus.Live, { plan, source: USAGE_SOURCE, windowList });
    } catch (error) {
      return createSnapshot(ProviderId.Codex, ProviderStatus.Offline, {
        source: USAGE_SOURCE,
        errorMessage: `已登入，但無法讀取 Codex 用量（${toErrorMessage(error)}）；${FALLBACK_HINT}`,
      });
    }
  },
};
