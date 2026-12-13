import { describe, expect, it } from 'vitest';
import { runCommand } from '../../src/main/lib/command-runner';

describe('runCommand 的環境變數', () => {
  it('停用 agy 背景更新，值必須是小寫 true（設成 1 無效，會閃出終端機視窗）', async () => {
    const result = await runCommand(process.execPath, ['-p', 'process.env.AGY_CLI_DISABLE_AUTO_UPDATE'], { timeoutMs: 10_000 });
    expect(result.stdout.trim()).toBe('true');
  });
});
