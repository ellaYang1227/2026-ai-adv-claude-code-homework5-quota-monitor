// 測試用的假 JSON-RPC 服務：模擬 codex app-server 的 stdio 協定，stdin 關閉時自行結束
// 參數：ok（正常回應）、error（請求回傳錯誤）、silent（不回應，用來測逾時）、exit（初始化後直接結束）
const mode = process.argv[2] ?? 'ok';
let buffer = '';
const reply = (message) => process.stdout.write(`${JSON.stringify(message)}\n`);

process.stdin.on('data', (chunk) => {
  buffer += chunk.toString();
  let index = buffer.indexOf('\n');
  while (index >= 0) {
    const message = JSON.parse(buffer.slice(0, index));
    buffer = buffer.slice(index + 1);
    index = buffer.indexOf('\n');
    if (mode === 'silent') continue;
    if (message.method === 'initialize') {
      process.stdout.write('log line that is not json\n');
      if (mode === 'exit') process.exit(3);
      reply({ id: message.id, result: { userAgent: 'fake' } });
    } else if (message.id !== undefined) {
      if (mode === 'error') reply({ id: message.id, error: { code: -32601, message: `unknown method ${message.method}` } });
      else reply({ id: message.id, result: { method: message.method, params: message.params } });
    }
  }
});
process.stdin.on('end', () => process.exit(0));
