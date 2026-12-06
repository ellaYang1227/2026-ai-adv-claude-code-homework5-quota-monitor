# AI 額度監控｜第五場作業

常駐在系統匣（Windows）／選單列（macOS）的桌面工具，集中查看 Claude、Codex、Google Antigravity 的用量與重置時間，並列出各家官方的額度計算方式。以 Electron + Vue 3 + TypeScript + Vite 實作，用量透過呼叫各工具的 CLI 取得，不解析本機紀錄檔。

## [作業5] AI 額度監控工具

| 功能 | 說明 |
|------|------|
| 先設計再開發 | 以 Claude Design 繪製系統匣面板、儀表板，以及未登入、未安裝、無法讀取等狀態，確認後才進入實作 |
| 用量讀取 | Claude 以 `claude auth status` 判斷登入與方案、以 `claude -p "/usage"` 讀取 5 小時工作階段與每週用量（不耗用額度）；Codex、Antigravity 偵測安裝與登入狀態 |
| 官方額度規則 | 每張卡片可展開「計算方式」，整理各家官方說明的 5 小時、每週與方案倍數規則，附官方連結 |
| 系統匣快速檢視 | 左鍵開啟面板、右鍵選單（開啟儀表板／立即同步／結束程式），底部顯示「最需注意」的額度 |
| 提醒 | 用量達門檻（80／90／95%）、重置前 15 分鐘或重置時發出系統通知，同一個重置週期只通知一次 |
| 監控設定 | 可關閉不用的工具（不顯示、不提醒）、切換同步頻率與系統／亮色／暗色外觀 |

儲存庫：[2026-ai-adv-claude-code-homework5-quota-monitor](https://github.com/ellaYang1227/2026-ai-adv-claude-code-homework5-quota-monitor)

> 🎨 設計稿：[Claude Design 畫布](https://claude.ai/artifact/8df4HLBQUkQ9TsndfZKKqH)（需登入）

| 畫面 | 暗色 | 亮色 |
|------|------|------|
| 儀表板 | <img src="./docs/images/dashboard-dark.png" alt="儀表板（暗色）" width="420" /> | <img src="./docs/images/dashboard-light.png" alt="儀表板（亮色）" width="420" /> |
| 系統匣面板 | <img src="./docs/images/tray-dark.png" alt="系統匣面板（暗色）" width="260" /> | <img src="./docs/images/tray-light.png" alt="系統匣面板（亮色）" width="260" /> |

---

## 目錄

- [快速開始](#快速開始)
- [開發指令](#開發指令)
- [專案結構](#專案結構)
- [推送前檢查](#推送前檢查)
- [測試](#測試)
- [CI / CD 與部署](#ci--cd-與部署)
- [核心機制](#核心機制)
- [已知限制](#已知限制)
- [疑難排解](#疑難排解)
- [技術棧](#技術棧)
- [相關文件](#相關文件)

## 快速開始

環境需求：Node.js 22 以上；要讀取 Claude 用量需先安裝並登入 Claude Code（`claude auth login`）。

```bash
### 1. 取得專案與安裝（一次性；請確認每步成功再往下）
git clone https://github.com/ellaYang1227/2026-ai-adv-claude-code-homework5-quota-monitor.git
cd 2026-ai-adv-claude-code-homework5-quota-monitor
npm ci
```

```bash
### 2. 啟動（日常使用）
npm run dev
```

啟動後會開啟儀表板並在系統匣出現圖示；關閉儀表板（✕ 或「縮到系統匣」）只會隱藏視窗，要結束程式請在系統匣圖示按右鍵選「結束程式」。

## 開發指令

### 開發與預覽

| 指令 | 用途 |
|------|------|
| `npm run dev` | 開發模式，畫面修改即時更新；主程序修改會自動重啟 Electron |
| `npm run build` | 建置主程序、preload 與畫面到 `out/` |
| `npm run start` | 建置後以正式版設定啟動，用來確認打包前的實際行為 |

### 檢查與測試

| 指令 | 用途 |
|------|------|
| `npm run typecheck` | **推送前必跑**。檢查畫面（含 `.vue`）與主程序／preload 兩邊的型別 |
| `npm test` | **推送前必跑**。執行 `tests/` 下所有單元測試 |
| `npm run icons` | 重新產生 `resources/` 的系統匣與應用程式圖示，修改圖示造型後才需要 |

## 專案結構

```text
.
├── .types/                  # 全域型別宣告（window.quotaApi）
├── docs/images/             # README 使用的截圖
├── resources/               # 系統匣與應用程式圖示（由 npm run icons 產生，請勿手改）
├── scripts/                 # 開發用腳本，不會打包進程式
├── src/
│   ├── main/                # Electron 主程序：偵測工具、排程同步、通知、視窗與系統匣
│   │   ├── lib/             # 與作業系統互動的底層封裝（執行外部指令）
│   │   ├── providers/       # 每個 AI 工具一支，負責偵測安裝、登入與讀取用量
│   │   ├── services/        # 有狀態的服務（設定存取、同步、提醒）
│   │   └── utils/           # 純函式，主要是 CLI 輸出解析，皆有單元測試
│   ├── preload/             # 以 contextBridge 提供畫面可呼叫的 API，不放邏輯
│   ├── renderer/            # Vue 畫面；儀表板與系統匣面板共用同一份程式，以路由區分
│   │   └── src/assets/styles/  # 全域樣式與設計 token（見「核心機制」）
│   └── shared/              # 主程序與畫面共用的型別、IPC 頻道與官方額度規則
├── tests/                   # 單元測試，目錄對應 src/main 與 src/renderer
├── out/                     # 建置產物（不進版控）
├── electron.vite.config.ts  # 主程序／preload／畫面三段的建置設定
├── package.json
├── package-lock.json
├── tsconfig.json            # 只負責串接下面兩份
├── tsconfig.node.json       # 主程序、preload、共用程式與設定檔
├── tsconfig.web.json        # 畫面與共用程式
└── vitest.config.ts         # 測試設定
```

## 推送前檢查

```bash
npm run typecheck
npm test
npm run build
```

- 修改 `src/shared/constants/QUOTA_RULES.ts` 的官方規則時，一併更新同檔的 `QUOTA_RULES_REVISION`，畫面會顯示「整理自官方說明 · 版本」。
- 新增官方說明連結時，網域要加進同檔的 `EXTERNAL_LINK_HOST_LIST`，否則主程序會擋下不開啟。

## 測試

使用 Vitest，範圍集中在不需要 Electron 的純函式：

| 範圍 | 測試內容 |
|------|----------|
| `tests/main/` | `/usage` 與 `auth status` 輸出解析（含實際取得的輸出）、重置時間轉換（跨年、12am／12pm、無效時間）、設定驗證、提醒去重與時間窗 |
| `tests/renderer/` | 倒數與時間格式、用量顏色門檻、20 格用量條亮格數、額度名稱縮寫 |

**尚未覆蓋**：Vue 元件、IPC、視窗與系統匣行為、實際呼叫 CLI 的 provider，目前以手動啟動確認。

## CI / CD 與部署

目前沒有設定 CI，也還沒有安裝檔打包流程，見「[已知限制](#已知限制)」。

## 核心機制

### 主程序與畫面的分工

畫面不能直接執行指令或讀檔，所有動作都經由 preload 的 `window.quotaApi`（定義在 `src/shared/types/api/ipc.types.ts`）交給主程序。主程序對畫面送來的資料一律重新驗證：設定經 `sanitizeSettings` 過濾，外部連結只開啟 `EXTERNAL_LINK_HOST_LIST` 內的 https 網址。

### 工具狀態

每次同步，每個工具會得到一個狀態，畫面依狀態決定顯示方式：

| 狀態 | 條件 | 畫面 |
|------|------|------|
| `live` | 讀到用量 | 用量條與重置倒數 |
| `offline` | 已安裝但讀不到用量 | 警告提示 + 官方規則（用量顯示「—」） |
| `signedOut` | 已安裝、未登入 | 登入指令 + 重新偵測 |
| `notFound` | 未安裝 | 虛線卡片，不提醒、不計入「最需注意」 |
| `paused` | 使用者關閉監控 | 不顯示卡片，只在「監控的工具」列出 |

### 同步與提醒

主程序每 30 秒檢查一次：到了同步間隔，或有額度已過重置時間，就重新同步。提醒以「工具 + 額度 + 重置時間」為鍵去重，同一個週期不會重複通知；電腦睡眠超過 10 分鐘才醒來時，不補發「已重置」通知。

### 外觀與樣式

外觀模式由主程序的 `nativeTheme.themeSource` 控制，畫面只跟隨 `prefers-color-scheme`，所以兩個視窗會同步切換。顏色、字級、間距都定義在 `abstracts/_tokens.scss`，由 `base/_root.scss` 輸出成 `--custom-` 開頭的 CSS 變數，元件內不寫死顏色。

## 已知限制

| 項目 | 現況 |
|------|------|
| Codex 用量 | 只偵測安裝與 `codex login status`；已登入時顯示「無法自動讀取」與官方規則，`/status` 能否非互動讀取尚未驗證 |
| Antigravity 用量 | 只偵測是否安裝；讀取 IDE 內部額度資料尚未實作 |
| 安裝檔 | 尚未加入 electron-builder 等打包工具；macOS 安裝檔需在 Mac 上建置與簽章 |
| macOS | 程式碼已處理選單列 Template 圖示與 GUI 程式的 PATH，但只在 Windows 上實際執行過 |

## 疑難排解

| 症狀 | 原因 | 處理 |
|------|------|------|
| `npm run dev` 出現 Electron failed to install correctly | Electron 執行檔是安裝後才下載，下載中斷時不會報錯 | 執行 `node node_modules/electron/install.js` |
| Claude 顯示 NOT FOUND，但終端機能執行 `claude` | 從開始選單／Finder 啟動的程式 PATH 較少 | 確認 `claude` 位於 `src/main/lib/command-runner.ts` 補上的常見路徑之一 |
| Claude 顯示 OFFLINE「無法解析 /usage 的輸出」 | Claude Code 改了 `/usage` 的顯示格式 | 依新格式更新 `parse-claude-output.ts` 的規則，並補一筆測試 |
| 設定想恢復預設 | 設定存在使用者資料夾的 `settings.json` | 結束程式後刪除 Windows `%APPDATA%\2026-ai-adv-claude-code-homework5-quota-monitor\settings.json`（macOS 在 `~/Library/Application Support/` 下同名資料夾） |
| 關掉視窗後程式還在 | 設計如此，關閉只會縮到系統匣 | 系統匣圖示右鍵 →「結束程式」 |

## 技術棧

| 技術 | 選用原因 |
|------|----------|
| Electron | 同一份程式支援 Windows 系統匣與 macOS 選單列，並能執行本機 CLI；開發機未安裝 Rust，因此不選 Tauri |
| electron-vite | 以 Vite 同時建置主程序、preload 與畫面，開發時畫面即時更新 |
| Vue 3 + Pinia + Vue Router | 儀表板與系統匣面板共用元件與狀態，以 hash 路由區分視窗 |
| TypeScript | 主程序與畫面共用型別（`src/shared`），IPC 兩端的資料格式由編譯器檢查 |
| Vitest | 與 Vite 共用設定，直接測試 CLI 解析等純函式 |
| @fontsource | 字型隨程式打包，離線也能正確顯示 |

## 相關文件

| 文件 | 連結 |
|------|------|
| 設計稿 | [Claude Design 畫布](https://claude.ai/artifact/8df4HLBQUkQ9TsndfZKKqH)（需登入） |
| Claude 額度說明 | [What is the Max plan?](https://support.claude.com/en/articles/11049741-what-is-the-max-plan) |
| Codex 額度說明 | [Codex Pricing](https://developers.openai.com/codex/pricing) |
| Antigravity 額度說明 | [Antigravity rate limits](https://blog.google/feed/new-antigravity-rate-limits-pro-ultra-subsribers/) |
