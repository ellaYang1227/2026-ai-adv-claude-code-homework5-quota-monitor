import { chmod, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { delimiter, join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { findExecutable } from '../../src/main/lib/command-runner';

const IS_WINDOWS = process.platform === 'win32';
const TOOL_NAME = 'quota-monitor-fake-tool';
const pathKey = Object.keys(process.env).find((key) => key.toUpperCase() === 'PATH') ?? 'PATH';

/** 在指定目錄建立假的執行檔，回傳完整路徑 */
const createTool = async (directory: string, fileName: string): Promise<string> => {
  const filePath = join(directory, fileName);
  await writeFile(filePath, IS_WINDOWS ? '@echo off\r\n' : '#!/bin/sh\n');
  if (!IS_WINDOWS) await chmod(filePath, 0o755);
  return filePath;
};

describe('findExecutable', () => {
  const originalPath = process.env[pathKey];
  const originalCwd = process.cwd();
  let binDirectory = '';
  let cwdDirectory = '';

  beforeEach(async () => {
    binDirectory = await mkdtemp(join(tmpdir(), 'quota-bin-'));
    cwdDirectory = await mkdtemp(join(tmpdir(), 'quota-cwd-'));
  });

  afterEach(async () => {
    process.env[pathKey] = originalPath;
    process.chdir(originalCwd);
    await rm(binDirectory, { recursive: true, force: true });
    await rm(cwdDirectory, { recursive: true, force: true });
  });

  it('依 PATH 順序找到執行檔並回傳完整路徑', async () => {
    const toolPath = await createTool(binDirectory, IS_WINDOWS ? `${TOOL_NAME}.cmd` : TOOL_NAME);
    process.env[pathKey] = binDirectory;
    expect(await findExecutable(TOOL_NAME)).toBe(toolPath);
  });

  it('不使用目前工作目錄，也略過 PATH 中的相對路徑', async () => {
    await createTool(cwdDirectory, IS_WINDOWS ? `${TOOL_NAME}.cmd` : TOOL_NAME);
    process.chdir(cwdDirectory);
    process.env[pathKey] = ['.', ''].join(delimiter);
    expect(await findExecutable(TOOL_NAME)).toBeNull();
  });

  it.runIf(IS_WINDOWS)('Windows 略過無副檔名的 shell 腳本，改用 .cmd', async () => {
    await createTool(binDirectory, TOOL_NAME);
    const cmdPath = await createTool(binDirectory, `${TOOL_NAME}.cmd`);
    process.env[pathKey] = binDirectory;
    expect(await findExecutable(TOOL_NAME)).toBe(cmdPath);
  });

  it('找不到時回傳 null', async () => {
    process.env[pathKey] = binDirectory;
    expect(await findExecutable(TOOL_NAME)).toBeNull();
  });
});
