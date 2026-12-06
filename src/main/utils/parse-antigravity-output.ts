import type { CommandResult } from '../lib/command-runner';

/** `agy usage` 的結果分類 */
export const AgyUsageState = {
  SignedIn: 'signedIn',
  SignedOut: 'signedOut',
  Failed: 'failed',
} as const;
export type AgyUsageState = (typeof AgyUsageState)[keyof typeof AgyUsageState];

/** 未登入時 agy 回應「Please sign in to view account usage.」（agy 1.5.25 實測） */
const SIGNED_OUT_PATTERN = /please sign in|sign in to view/i;

/**
 * 判斷 `agy usage --json` 的執行結果
 * @param result - 指令結果
 * @returns 已登入、未登入或其他失敗
 * @example
 * classifyAgyUsage({ exitCode: 1, stdout: '', stderr: 'Error: Please sign in to view account usage.' }) // 'signedOut'
 */
export const classifyAgyUsage = (result: CommandResult): AgyUsageState => {
  if (SIGNED_OUT_PATTERN.test(`${result.stdout}\n${result.stderr}`)) return AgyUsageState.SignedOut;
  return result.exitCode === 0 ? AgyUsageState.SignedIn : AgyUsageState.Failed;
};

/**
 * 取出給使用者看的錯誤訊息（去掉 agy 自帶的「Error:」前綴）
 * @param result - 指令結果
 * @returns 第一行錯誤訊息；沒有內容時回傳 null
 */
export const toAgyErrorMessage = (result: CommandResult): string | null => {
  const firstLine = `${result.stderr}\n${result.stdout}`.split(/\r?\n/).map((line) => line.trim()).find(Boolean);
  return firstLine ? firstLine.replace(/^error:\s*/i, '') : null;
};
