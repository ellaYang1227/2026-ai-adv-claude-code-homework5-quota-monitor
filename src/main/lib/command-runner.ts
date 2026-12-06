import { spawn } from 'node:child_process';
import type { ChildProcess, ChildProcessWithoutNullStreams } from 'node:child_process';
import { homedir } from 'node:os';
import { delimiter, join } from 'node:path';

export interface CommandResult {
  stdout: string
  stderr: string
  exitCode: number
}

export interface RunCommandOptions {
  timeoutMs: number
}

const IS_WINDOWS = process.platform === 'win32';
const MAX_OUTPUT_LENGTH = 1024 * 1024;

/**
 * 從 Finder / 開始選單啟動的 GUI 程式，PATH 常常不含使用者自己裝的 CLI 路徑，這裡補上常見位置
 * 程式執行中才安裝的 CLI 也不會出現在既有的 PATH，同樣靠這份清單找到
 * - `~/.local/bin`：Claude Code、Antigravity CLI（macOS／Linux）的預設位置
 * - `%LOCALAPPDATA%\agy\bin`：Antigravity CLI 在 Windows 的預設位置（見官方 install.ps1）
 */
const EXTRA_PATH_LIST = IS_WINDOWS
  ? [
      join(homedir(), '.local', 'bin'),
      join(homedir(), 'AppData', 'Roaming', 'npm'),
      join(process.env.LOCALAPPDATA ?? join(homedir(), 'AppData', 'Local'), 'agy', 'bin'),
    ]
  : [join(homedir(), '.local', 'bin'), '/opt/homebrew/bin', '/usr/local/bin', join(homedir(), '.npm-global', 'bin')];

const buildCommandEnv = (): NodeJS.ProcessEnv => {
  const pathKey = Object.keys(process.env).find((key) => key.toUpperCase() === 'PATH') ?? 'PATH';
  const currentPathList = (process.env[pathKey] ?? '').split(delimiter).filter(Boolean);
  const mergedPathList = [...new Set([...currentPathList, ...EXTRA_PATH_LIST])];
  return { ...process.env, [pathKey]: mergedPathList.join(delimiter), NO_COLOR: '1', FORCE_COLOR: '0' };
};

/**
 * 啟動外部指令（補上常見 PATH、隱藏視窗）
 * @param file - 執行檔完整路徑
 * @param argList - 參數（只使用程式內的固定字串，不接受使用者輸入）
 * @returns 子程序；stdin / stdout / stderr 皆為 pipe
 */
export const spawnCommand = (file: string, argList: string[]): ChildProcessWithoutNullStreams => {
  // Windows 上 .cmd / .bat 必須交給 cmd.exe 執行；參數皆為程式內的固定字串，由 Node 負責加引號
  const isBatchFile = IS_WINDOWS && /\.(cmd|bat)$/i.test(file);
  const command = isBatchFile ? (process.env.ComSpec ?? 'cmd.exe') : file;
  const commandArgList = isBatchFile ? ['/d', '/c', file, ...argList] : argList;
  return spawn(command, commandArgList, { env: buildCommandEnv(), windowsHide: true });
};

/**
 * 強制結束子程序；Windows 上連同它啟動的子程序一起結束（.cmd 會再啟動 node 等程序）
 * @param child - 要結束的子程序
 */
export const killProcessTree = (child: ChildProcess): void => {
  if (child.exitCode !== null || child.pid === undefined) return;
  if (IS_WINDOWS) {
    spawn('taskkill.exe', ['/pid', String(child.pid), '/T', '/F'], { windowsHide: true }).on('error', () => child.kill());
    return;
  }
  child.kill();
};

/**
 * 執行外部指令並收集輸出；指令以非 0 結束不會丟錯，由呼叫端依 exitCode 判斷
 * @param file - 執行檔完整路徑
 * @param argList - 參數（只使用程式內的固定字串，不接受使用者輸入）
 * @param options.timeoutMs - 逾時毫秒數，逾時會終止程序並丟錯
 * @returns 標準輸出、錯誤輸出與結束碼
 * @throws {Error} 無法啟動、逾時或輸出過大時
 */
export const runCommand = (file: string, argList: string[], options: RunCommandOptions): Promise<CommandResult> =>
  new Promise((resolve, reject) => {
    const child = spawnCommand(file, argList);

    let stdout = '';
    let stderr = '';
    let isSettled = false;

    const settle = (callback: () => void) => {
      if (isSettled) return;
      isSettled = true;
      clearTimeout(timer);
      callback();
    };

    const timer = setTimeout(() => {
      killProcessTree(child);
      settle(() => reject(new Error(`指令逾時（${Math.round(options.timeoutMs / 1000)} 秒）`)));
    }, options.timeoutMs);

    const append = (current: string, chunk: Buffer): string => {
      const next = current + chunk.toString('utf8');
      if (next.length > MAX_OUTPUT_LENGTH) {
        child.kill();
        settle(() => reject(new Error('指令輸出過大')));
      }
      return next;
    };

    child.stdout.on('data', (chunk: Buffer) => { stdout = append(stdout, chunk); });
    child.stderr.on('data', (chunk: Buffer) => { stderr = append(stderr, chunk); });
    child.on('error', (error) => settle(() => reject(error)));
    child.on('close', (exitCode) => settle(() => resolve({ stdout, stderr, exitCode: exitCode ?? -1 })));

    // 不提供任何輸入，避免 CLI 等待 stdin
    child.stdin.end();
  });

/**
 * 在 PATH（含補上的常見路徑）中尋找執行檔
 * @param name - 指令名稱，例如 `claude`
 * @returns 第一個找到的完整路徑；找不到時回傳 null
 */
export const findExecutable = async (name: string): Promise<string | null> => {
  try {
    const result = await runCommand(IS_WINDOWS ? 'where.exe' : 'which', [name], { timeoutMs: 5000 });
    if (result.exitCode !== 0) return null;
    const pathList = result.stdout.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
    // Windows 的 where 可能同時找到無副檔名的 shell 腳本與 .exe / .cmd，優先使用可直接執行的
    return pathList.find((path) => !IS_WINDOWS || /\.(exe|cmd|bat)$/i.test(path)) ?? null;
  } catch (_error) {
    return null;
  }
};
