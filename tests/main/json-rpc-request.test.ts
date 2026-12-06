import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { requestJsonRpc } from '../../src/main/lib/json-rpc-request';

const FAKE_SERVER = join(__dirname, '../fixtures/fake-json-rpc-server.cjs');
const OPTIONS = { timeoutMs: 5000, clientName: 'test', clientVersion: '0.0.0' };

describe('requestJsonRpc', () => {
  it('初始化後送出請求並回傳 result（略過非 JSON 的輸出行）', async () => {
    await expect(requestJsonRpc(process.execPath, [FAKE_SERVER, 'ok'], 'account/rateLimits/read', OPTIONS))
      .resolves.toEqual({ method: 'account/rateLimits/read', params: null });
  });

  it('對方回傳錯誤時丟出錯誤訊息', async () => {
    await expect(requestJsonRpc(process.execPath, [FAKE_SERVER, 'error'], 'account/rateLimits/read', OPTIONS))
      .rejects.toThrow('unknown method account/rateLimits/read');
  });

  it('程序提前結束時丟錯', async () => {
    await expect(requestJsonRpc(process.execPath, [FAKE_SERVER, 'exit'], 'account/rateLimits/read', OPTIONS))
      .rejects.toThrow('程序提前結束');
  });

  it('沒有回應時逾時', async () => {
    await expect(requestJsonRpc(process.execPath, [FAKE_SERVER, 'silent'], 'account/rateLimits/read', { ...OPTIONS, timeoutMs: 800 }))
      .rejects.toThrow('指令逾時');
  });
});
