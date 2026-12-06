import { killProcessTree, spawnCommand } from './command-runner';

export interface JsonRpcRequestOptions {
  timeoutMs: number
  /** initialize 時告訴對方的用戶端名稱 */
  clientName: string
  clientVersion: string
}

interface JsonRpcMessage {
  id?: number
  result?: unknown
  error?: { message?: string }
}

const INITIALIZE_ID = 1;
const REQUEST_ID = 2;
const MAX_OUTPUT_LENGTH = 1024 * 1024;

/**
 * 啟動以 stdio 溝通的 JSON-RPC 服務（每行一則 JSON），初始化後送出一個請求，取得結果就關閉
 * @param file - 執行檔完整路徑
 * @param argList - 啟動參數（程式內固定字串）
 * @param method - 要呼叫的方法（呼叫端只能傳入唯讀方法）
 * @param options - 逾時與用戶端資訊
 * @returns 該請求的 result
 * @throws {Error} 無法啟動、逾時、對方回傳錯誤，或程序提前結束時
 * @remarks 結束方式是關閉 stdin，讓服務自行結束；逾時才強制結束整個程序樹
 */
export const requestJsonRpc = (file: string, argList: string[], method: string, options: JsonRpcRequestOptions): Promise<unknown> =>
  new Promise((resolve, reject) => {
    const child = spawnCommand(file, argList);
    let buffer = '';
    let isSettled = false;

    const send = (message: object) => child.stdin.write(`${JSON.stringify(message)}\n`);

    const settle = (callback: () => void) => {
      if (isSettled) return;
      isSettled = true;
      clearTimeout(timer);
      child.stdin.end();
      callback();
    };

    const timer = setTimeout(() => {
      killProcessTree(child);
      settle(() => reject(new Error(`指令逾時（${Math.round(options.timeoutMs / 1000)} 秒）`)));
    }, options.timeoutMs);

    const handleMessage = (message: JsonRpcMessage) => {
      if (message.id === INITIALIZE_ID) {
        if (message.error) {
          settle(() => reject(new Error(message.error?.message ?? '初始化失敗')));
          return;
        }
        send({ method: 'initialized' });
        send({ id: REQUEST_ID, method, params: null });
        return;
      }
      if (message.id !== REQUEST_ID) return;
      if (message.error) settle(() => reject(new Error(message.error?.message ?? `${method} 失敗`)));
      else settle(() => resolve(message.result));
    };

    child.stdout.on('data', (chunk: Buffer) => {
      buffer += chunk.toString('utf8');
      if (buffer.length > MAX_OUTPUT_LENGTH) {
        killProcessTree(child);
        settle(() => reject(new Error('指令輸出過大')));
        return;
      }
      let newlineIndex = buffer.indexOf('\n');
      while (newlineIndex >= 0) {
        const line = buffer.slice(0, newlineIndex).trim();
        buffer = buffer.slice(newlineIndex + 1);
        if (line !== '') {
          try {
            handleMessage(JSON.parse(line) as JsonRpcMessage);
          } catch (_error) {
            // 不是 JSON 的輸出行（例如記錄訊息）直接略過
          }
        }
        newlineIndex = buffer.indexOf('\n');
      }
    });
    // stderr 只是記錄，讀掉避免緩衝區塞滿
    child.stderr.on('data', () => undefined);
    child.on('error', (error) => settle(() => reject(error)));
    child.on('close', (exitCode) => settle(() => reject(new Error(`程序提前結束（結束代碼 ${exitCode ?? -1}）`))));

    send({ id: INITIALIZE_ID, method: 'initialize', params: { clientInfo: { name: options.clientName, version: options.clientVersion } } });
  });
