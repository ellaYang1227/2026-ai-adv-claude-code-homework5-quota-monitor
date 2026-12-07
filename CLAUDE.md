# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## 專案目標

AI 額度監控：Electron 桌面程式（Windows／macOS），在系統匣與儀表板一次顯示 Claude Code、Codex、Antigravity 三個 AI 工具的用量、重置時間與官方額度規則，並在接近上限或額度重置時發系統通知。用量只靠各家 CLI 自動讀取，**不提供手動輸入用量**（曾刻意移除，不要加回來）。

技術棧：Electron + Vue 3 + TypeScript + electron-vite + Pinia + SCSS，測試用 Vitest，打包用 electron-builder。

## 常用指令

```bash
npm install
npm run dev                 # 開發模式（熱更新）
npm run build               # 建置到 out/
npm start                   # 以建置結果啟動
npm run typecheck           # vue-tsc（renderer）+ tsc（main／preload）
npm test                    # Vitest，全部測試
npx vitest run tests/main/parse-claude-output.test.ts   # 單一測試檔
npx vitest run -t "找不到時回傳 null"                    # 依測試名稱篩選
npm run dist:win            # 打包 Windows 安裝檔到 dist/（dist:mac 同理）
npm run icons               # 由 scripts/generate-icons.mjs 重新產生圖示
```

推送前：`npm run typecheck && npm test && npm run build`。

發布：先把 `package.json` 的 `version` 改好並推上去，再推同版本的 `v*` tag；`.github/workflows/release.yml` 會驗證版本一致、跑型別檢查與測試、打包兩個平台並建立 GitHub Release。tag 一推就公開發布，沒有審核關卡。

## 架構

三層，靠 `@shared` 共用型別與常數（路徑別名：`@shared` → `src/shared`，`@` → `src/renderer/src`）：

- **主程序 `src/main/`**：唯一能執行指令、讀寫檔案、連網的地方。
  - `providers/`：每個工具一個 `QuotaProvider`（`isInstalled` 只檢查安裝；`check` 完整偵測安裝 → 登入 → 用量），回傳 `ProviderSnapshot`，狀態為 live／offline／signedOut／notFound／paused。
    - Claude：`claude auth status` + `claude -p --no-session-persistence /usage`
    - Codex：`codex login status` + 啟動 `codex app-server`，以 JSON-RPC（`lib/json-rpc-request.ts`）呼叫 `account/rateLimits/read`
    - Antigravity：`agy usage --json`
  - `lib/command-runner.ts`：所有外部指令的入口。`findExecutable` 自己依 PATH 搜尋（不用 `where.exe`／`which`、不搜工作目錄、略過相對路徑），`spawnCommand` 以參數陣列執行、不開 shell，`.cmd` 經 System32 的 `cmd.exe /d /c`；子程序 PATH 補上常見安裝路徑。
  - `utils/parse-*.ts`：把 CLI 輸出解析成用量資料，是測試的主要對象；CLI 改格式時改這裡。
  - `services/`：`quota-service`（同步，同時間只跑一次）、`alert-service` + `utils/collect-alerts.ts`（門檻與重置提醒，以「工具＋額度＋重置時間」去重）、`settings-store`（userData 下的 `settings.json`，經 `sanitizeSettings` 驗證）、`update-service`（electron-updater 讀 GitHub Releases）、`login-item`。
  - `index.ts`：組裝以上服務；每 30 秒檢查是否到同步間隔或有額度已過重置時間。
  - `windows/window-manager.ts`、`tray/tray-manager.ts`：儀表板與系統匣面板兩個視窗共用同一份 renderer（hash 路由 `#/dashboard`、`#/tray`），導覽與外部連結都經白名單檢查。
- **preload `src/preload/`**：只暴露 `window.quotaApi`，介面定義在 `src/shared/types/api/ipc.types.ts`。主程序 `ipc/register-ipc.ts` 只接受來自程式自己頁面的 IPC，畫面送來的資料一律重新驗證。
- **renderer `src/renderer/src/`**：Vue 3 + Pinia（`stores/quotaStore.ts`），只顯示主程序推來的快照，不直接執行任何指令。

官方額度規則與外部連結白名單在 `src/shared/constants/QUOTA_RULES.ts`：改規則時一併更新 `QUOTA_RULES_REVISION`；新增官方連結網域要加進 `EXTERNAL_LINK_HOST_LIST`，否則主程序會擋下。

## 慣例

- SCSS：顏色、字級、間距定義在 `abstracts/_tokens.scss`，輸出成 `--custom-` 開頭的 CSS 變數；元件內不寫死顏色。外觀模式由主程序 `nativeTheme.themeSource` 控制，畫面只跟隨 `prefers-color-scheme`。
- 測試集中在不需 Electron 的純函式（`tests/main/`、`tests/renderer/`）；Vue 元件、IPC、視窗與實際呼叫 CLI 的 provider 以手動啟動確認。
- 手動測試不要動到使用者已安裝的 App：以 `./node_modules/electron/dist/electron.exe . --user-data-dir=<暫存資料夾>` 啟動隔離的實例。
- 不使用付費的程式碼簽章憑證。
- Commit 訊息格式為 `{type}({scope}): {動作}: {說明}`，說明用繁體中文，例如 `fix: edit: 尋找執行檔不再搜尋工作目錄`；不加 Co-Authored-By 或任何 AI 署名。
- 修改資料存取、外部指令或連線行為時，同步更新 README「資料與權限」一節，讓說明與實際行為一致。

## 安全規則

- **不可以印出、記錄或寫入任何 token、API Key、密碼**：不 `console.log` CLI 的原始輸出或錯誤內容中的帳號資訊，不寫進 `settings.json`、log 或測試 fixture；解析 CLI 輸出時只取需要的欄位（登入狀態、方案、用量百分比、重置時間）。
- **機密資料一律放在 `.env` 或系統鑰匙圈**，不寫進原始碼或設定檔；`.env`、`.env.*` 已在 `.gitignore`，新增其他機密檔案類型時一併加入。
- **讀取其他工具的設定或登入資訊時只能讀取，不可以修改**：不寫入 `~/.claude`、`~/.codex`、`~/.gemini` 等目錄；登入由各家 CLI 自己處理。Codex `app-server` 只能呼叫唯讀的 `account/rateLimits/read`，不可呼叫任何會改變狀態的方法（例如 `account/rateLimitResetCredit/consume`）。
- 執行外部指令時參數只能是程式內的固定字串，不可把使用者輸入或畫面送來的資料拼進指令。
