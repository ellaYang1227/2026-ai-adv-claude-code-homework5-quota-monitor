import { describe, expect, it } from 'vitest';
import { AgyUsageState, classifyAgyUsage, toAgyErrorMessage } from '../../src/main/utils/parse-antigravity-output';

// agy 1.5.25 未登入時實際取得的輸出（2026-12-06）
const SIGNED_OUT_RESULT = {
  exitCode: 1,
  stdout: '',
  stderr: 'Error: Please sign in to view account usage. Launch the CLI without arguments to sign in.\n',
};

describe('classifyAgyUsage', () => {
  it('實際的未登入輸出判斷為未登入', () => {
    expect(classifyAgyUsage(SIGNED_OUT_RESULT)).toBe(AgyUsageState.SignedOut);
  });

  it('成功結束視為已登入', () => {
    expect(classifyAgyUsage({ exitCode: 0, stdout: '{}', stderr: '' })).toBe(AgyUsageState.SignedIn);
  });

  it('其他錯誤不誤判為未登入', () => {
    expect(classifyAgyUsage({ exitCode: 1, stdout: '', stderr: 'Error: network unreachable' })).toBe(AgyUsageState.Failed);
  });
});

describe('toAgyErrorMessage', () => {
  it('去掉 Error: 前綴並只取第一行', () => {
    expect(toAgyErrorMessage({ exitCode: 1, stdout: '', stderr: 'Error: network unreachable\nmore detail' })).toBe('network unreachable');
  });

  it('沒有輸出時回傳 null', () => {
    expect(toAgyErrorMessage({ exitCode: 1, stdout: '', stderr: '  \n' })).toBeNull();
  });
});
