# AI 額度監控｜第五場作業

> **AI 額度監控：在系統匣隨時看到 Claude、Codex、Antigravity 還剩多少額度、什麼時候重置。**

常駐在 Windows 系統匣／macOS 選單列的桌面工具，用一個畫面集中顯示各家 AI 程式開發工具的用量、重置倒數與官方額度計算方式，快用完或重置時發出系統通知。以 Electron + Vue 3 + TypeScript + Vite 實作，用量透過呼叫各工具自己的 CLI 取得。

儲存庫：[2026-ai-adv-claude-code-homework5-quota-monitor](https://github.com/ellaYang1227/2026-ai-adv-claude-code-homework5-quota-monitor)

> 🎨 設計稿：[Claude Design 畫布](https://claude.ai/artifact/8df4HLBQUkQ9TsndfZKKqH)（需登入）

## 解決什麼問題

**適合誰**：同時訂閱多個 AI 程式開發工具的開發者，例如 Claude Pro／Max（Claude Code）、ChatGPT Plus／Pro（Codex）、Google AI Pro（Antigravity）。

**沒有這個工具時的不方便**：

- 每家的額度規則都不一樣：Claude 是「5 小時滾動 + 每週固定時間重置」，Codex 依方案有或沒有 5 小時限制，Antigravity 的 Gemini 與 Claude／GPT 模型各自計算。要記住規則得分別翻各家說明頁。
- 查用量的地方分散：Claude 要在終端機輸入 `/usage`、Codex 要進設定的 Usage 頁、Antigravity 要開 IDE 設定，沒有一個地方能一次看完。
- 常常做到一半才發現額度用完被擋下，或不知道還要等多久才重置；CLI 顯示的「resets Dec 10, 11am」也要自己換算還剩幾小時。

## 功能特色

| 功能 | 說明 | 原本的做法 |
|------|------|------------|
| 一個畫面看全部 | 儀表板與系統匣面板同時列出 Claude、Codex、Antigravity，以 20 格用量條和顏色（≥75% 警告、≥90% 危險）標示用量 | 分別開終端機、設定頁查看 |
| 重置倒數 | 依 CLI 回報的重置時間換算成「剩 2 小時 14 分」，最先重置的額度排在最上方 | 自己把日期時間換算成剩餘時間 |
| 用量與重置提醒 | 用量達門檻（80／90／95%）、重置前 15 分鐘或重置時發出系統通知，同一個週期只通知一次 | 用完被擋下才發現 |
| 官方額度規則 | 每張卡片可展開「計算方式」，整理各家官方說明的 5 小時、每週與方案倍數規則，附官方連結 | 翻各家說明頁、文章 |
| 系統匣常駐 | 左鍵開啟快速面板、右鍵選單（開啟儀表板／立即同步／結束程式），底部顯示「最需注意」的額度；可設定開機自動啟動 | 每次要查都得切換視窗、輸入指令 |
| 自動更新 | 每 6 小時到 GitHub Releases 檢查新版本。Windows 在背景下載、結束程式時自動安裝；macOS 因沒有付費簽章，改為通知並開啟下載頁。可在「設定」關閉 | 自己留意新版本、重新下載安裝 |
| 狀態引導 | 未登入時直接顯示要執行的登入指令；未安裝的工具不提醒，也可以關閉不用的工具 | 讀不到用量時不知道原因 |

> 三個工具都能讀取實際用量（Antigravity 需安裝 Antigravity CLI `agy`）；各方案實測範圍與限制見「[已知限制](#已知限制)」。

## 作品截圖

### 系統畫面

Windows 11 實機全螢幕截圖。圖示預設收在工作列的「^」裡，可以拖到工作列上常駐顯示；滑鼠停在圖示上會顯示目前最需注意的用量。

| 畫面 | 截圖 |
|------|------|
| 快速面板：左鍵點系統匣圖示開啟，點面板外任何地方就收起；底部「開啟儀表板」可切到完整畫面 | <img src="./docs/images/system-tray.png" alt="全螢幕：點系統匣圖示後，在工作列右下方開啟的快速面板，列出三個工具的用量" width="640" /> |
| 右鍵選單：開啟儀表板、立即同步、結束程式；有新版下載完成時，會多一個「重新啟動以更新到 x.y.z」 | <img src="./docs/images/system-menu.png" alt="全螢幕：系統匣圖示的右鍵選單：開啟儀表板、立即同步、結束程式" width="640" /> |
| 系統通知：第一次按 ✕ 關閉儀表板時提醒程式仍在系統匣執行；用量超過門檻、額度重置時也用同樣的系統通知 | <img src="./docs/images/system-notification.png" alt="全螢幕：第一次關閉儀表板時的系統通知：AI 額度監控仍在執行" width="640" /> |

### 工具畫面

| 畫面 | 暗色 | 亮色 |
|------|------|------|
| 儀表板 | <img src="./docs/images/dashboard-dark.png" alt="儀表板（暗色）" width="420" /> | <img src="./docs/images/dashboard-light.png" alt="儀表板（亮色）" width="420" /> |
| 系統匣面板 | <img src="./docs/images/tray-dark.png" alt="系統匣面板（暗色）" width="260" /> | <img src="./docs/images/tray-light.png" alt="系統匣面板（亮色）" width="260" /> |
| 儀表板：未登入與未安裝 | <img src="./docs/images/dashboard-states-dark.png" alt="儀表板：Codex 未登入、Antigravity 未安裝（暗色）" width="420" /> | <img src="./docs/images/dashboard-states-light.png" alt="儀表板：Codex 未登入、Antigravity 未安裝（亮色）" width="420" /> |
| 系統匣面板：未登入與未安裝 | <img src="./docs/images/tray-states-dark.png" alt="系統匣面板：Codex 未登入、Antigravity 未安裝（暗色）" width="260" /> | <img src="./docs/images/tray-states-light.png" alt="系統匣面板：Codex 未登入、Antigravity 未安裝（亮色）" width="260" /> |
| 儀表板：用量警示（示意數據） | <img src="./docs/images/dashboard-alert-dark.png" alt="儀表板：Claude 5 小時 92% 顯示紅色、每週 78% 顯示橘色（暗色）" width="420" /> | <img src="./docs/images/dashboard-alert-light.png" alt="儀表板：Claude 5 小時 92% 顯示紅色、每週 78% 顯示橘色（亮色）" width="420" /> |
| 系統匣面板：用量警示（示意數據） | <img src="./docs/images/tray-alert-dark.png" alt="系統匣面板：Claude 5 小時 92% 顯示紅色、每週 78% 顯示橘色（暗色）" width="260" /> | <img src="./docs/images/tray-alert-light.png" alt="系統匣面板：Claude 5 小時 92% 顯示紅色、每週 78% 顯示橘色（亮色）" width="260" /> |

未登入的工具會直接顯示登入指令；未安裝的工具改用虛線卡片，不提醒、也不計入「最需注意」。

用量條與百分比依用量變色：75% 以上為橘色（警告）、90% 以上為紅色（危險），其餘為主色；這個門檻固定，不受「用量達到時提醒」設定影響。「用量警示」兩列截圖的用量數字為示意（截圖時暫時替換畫面上的數值），其餘為實際讀取結果。

### 運作概念

```mermaid
flowchart LR
  subgraph CLI["本機 CLI（各工具自己的指令）"]
    A["claude auth status<br/>登入狀態與方案"]
    B["claude -p /usage<br/>5 小時與每週用量"]
    C["codex login status<br/>codex app-server<br/>登入狀態、方案與用量"]
    D["agy usage --json<br/>登入狀態與各模型群組用量（Antigravity CLI）"]
  end

  subgraph MAIN["Electron 主程序"]
    E["providers<br/>執行指令、解析輸出"]
    F["quota-service<br/>同步排程（5／15 分鐘、重置時）"]
    G["alert-service<br/>門檻與重置判斷、去重"]
    S[("settings.json<br/>使用者設定")]
    U["update-service<br/>自動檢查更新（可關閉）"]
  end

  subgraph UI["顯示"]
    H["儀表板"]
    I["系統匣面板"]
    J["系統通知"]
  end

  A & B & C & D --> E --> F
  F --> G --> J
  F -- IPC --> H
  F -- IPC --> I
  S <--> F
  B -. "CLI 以你既有的登入<br/>向 Anthropic 查詢" .-> X(["Anthropic API"])
  C -. "CLI 以你既有的登入<br/>向 OpenAI 查詢" .-> Y(["OpenAI API"])
  D -. "CLI 以你既有的登入<br/>向 Google 查詢" .-> Z(["Google API"])
  U -. "HTTPS 讀取版本資訊<br/>Windows 另下載安裝檔" .-> R(["GitHub Releases"])
```

圖中虛線是會連出本機的地方：前三條由各家 CLI 以你既有的登入發出，是 CLI 本身的行為；只有最後一條（自動檢查更新）由本程式發出。詳見「[資料與權限](#資料與權限)」。

---

## 目錄

- [安裝](#使用方式)
- [資料與權限](#資料與權限)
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
- [開發過程](#開發過程)
- [相關文件](#相關文件)

## 使用方式

支援 Windows 10／11 與 macOS（Apple 晶片、Intel）。一般使用者照本節安裝即可；要從原始碼執行請見「[快速開始](#快速開始)」。

### 一般使用者安裝

到 [Releases](https://github.com/ellaYang1227/2026-ai-adv-claude-code-homework5-quota-monitor/releases/latest) 下載對應系統的安裝檔。安裝檔沒有付費的程式碼簽章，第一次開啟時系統會跳出警告，照下表處理一次即可。Release 另附 `SHA256SUMS.txt`，可用來核對下載的檔案是否完整、未被竄改（Windows：`certutil -hashfile <檔名> SHA256`；macOS：`shasum -a 256 <檔名>`）。

| 系統 | 下載檔案 | 安裝與第一次開啟 |
|------|----------|------------------|
| Windows 10／11 | `ai-quota-monitor-<版本>-windows-setup.exe` | 執行安裝檔；出現「Windows 已保護您的電腦」時按「其他資訊」→「仍要執行」。安裝在使用者資料夾，不需要系統管理員權限 |
| macOS（Apple 晶片） | `ai-quota-monitor-<版本>-mac-arm64.dmg` | 打開 dmg，把 App 拖進「應用程式」。第一次開啟被擋下時，到「系統設定 › 隱私權與安全性」按「強制打開」 |
| macOS（Intel） | `ai-quota-monitor-<版本>-mac-x64.dmg` | 同上 |

macOS 若顯示「已損毀，無法打開」，在終端機執行下列指令移除下載標記後再開啟：

```bash
xattr -dr com.apple.quarantine "/Applications/AI Quota Monitor.app"
```

使用前提：電腦上要有 Claude Code 並已登入（`claude auth login`），否則 Claude 會顯示未安裝或未登入。想要開機就常駐系統匣，可在儀表板「設定」打開「開機時自動啟動」。之後的新版本會自動更新（Windows）或通知（macOS），不必再回來下載，見「功能特色」的自動更新。目前版本顯示在儀表板最底部與系統匣面板標題上方。

### 移除

先在系統匣圖示按右鍵 →「結束程式」，再依系統移除。移除不會影響 Claude Code、Codex 本身的登入資料與設定。

| 系統 | 移除方式 | 會留下的資料 |
|------|----------|--------------|
| Windows | 「設定 › 應用程式 › 已安裝的應用程式」找到「AI Quota Monitor」→ ⋯ →「解除安裝」。開機自動啟動的登錄值會一併移除 | 設定與快取 `%APPDATA%\AI Quota Monitor\`，重新安裝時沿用；要完全清除請手動刪除此資料夾 |
| macOS | 先在儀表板關閉「開機時自動啟動」（或到「系統設定 › 一般 › 登入項目」移除），再把「應用程式」中的「AI Quota Monitor」拖到垃圾桶 | 設定與快取 `~/Library/Application Support/AI Quota Monitor/`，要完全清除請手動刪除 |

## 資料與權限

這個工具在本機執行，**不會送出用量、設定或任何個人資料**，也沒有使用統計或錯誤回報。唯一由程式本身發出的連線是「自動檢查更新」（可關閉）。

| 項目 | 內容 |
|------|------|
| 執行的指令 | 找執行檔：程式自己依 PATH 順序檢查 `claude`、`codex`、`antigravity`、`agy` 是否存在（不執行 `where.exe`／`which`，不搜尋目前工作目錄，略過 PATH 中的相對路徑；Windows 只接受 `.exe`、`.cmd`、`.bat`）。Claude：`claude auth status`、`claude -p --no-session-persistence "/usage"`（舊版 CLI 不支援此參數時改用 `claude -p "/usage"`）；Codex：`codex login status`，以及啟動 `codex app-server`（Codex 桌面版與 IDE 外掛使用的服務）後只呼叫唯讀的 `account/rateLimits/read`，讀完即關閉；Antigravity：`agy usage --json`（只查詢帳號額度，不開啟 AI 對話）。參數都是程式內固定的字串，不接受外部輸入；Windows 的 `.cmd` 經由 `cmd.exe` 執行。執行時會在「子程序」的 PATH 後面補上常見安裝路徑（`~/.local/bin`、npm 全域路徑、Homebrew 路徑，以及 Windows 的 `%LOCALAPPDATA%\agy\bin`），不修改系統環境變數 |
| Claude Code 設定 | `claude -p` 會以你自己的 Claude Code 設定執行；如果你設定了 SessionStart 等 hooks，可能會在每次同步時被觸發 |
| 讀取的檔案 | 讀取自己的 `settings.json`。不讀任何登入憑證、token 或對話紀錄，登入資料由各家 CLI 自己讀取；`claude auth status` 的輸出只取登入狀態與方案名稱，`agy usage --json` 的輸出只取各額度的剩餘比例與重置時間，不保存其他欄位。只檢查 Antigravity 是否安裝：PATH 上的 `antigravity` 或 `agy`，或 IDE 安裝路徑（Windows `%LOCALAPPDATA%\Programs\Antigravity\Antigravity.exe`；macOS `/Applications` 或 `~/Applications` 下的 `Antigravity.app`），不讀內容 |
| 寫入的檔案 | 使用者設定 `settings.json`（存檔時先寫 `settings.json.tmp` 再改名）與 Electron 快取，位於 Windows `%APPDATA%\AI Quota Monitor\`、macOS `~/Library/Application Support/AI Quota Monitor/`。Windows 自動更新下載的安裝檔暫存在 `%LOCALAPPDATA%\2026-ai-adv-claude-code-homework5-quota-monitor-updater`。查詢用量時加上 `--no-session-persistence`，不會在 `~/.claude/projects` 留下對話紀錄（舊版 Claude Code 不支援此參數時仍會留下）。此外，各家 CLI 被呼叫時會在自己的資料夾寫入 log 與快取，這是 CLI 本身的行為，本程式不讀也不改這些檔案：例如 Codex 的 `~/.codex/logs_2.sqlite`、`models_cache.json`；Antigravity CLI 每執行一次 `agy usage` 就會在 `~/.gemini/antigravity-cli/log/` 新增一個 log 檔，每 5 分鐘同步一天約 288 個，可自行清理或調低同步頻率 |
| 系統設定 | 只有打開「開機時自動啟動」時，才會把程式加入系統的登入項目（Windows 為目前使用者的啟動登錄機碼，macOS 為登入項目）；關閉即移除，Windows 解除安裝時也會清除。Windows 安裝程式另會建立開始選單捷徑與解除安裝資訊 |
| 系統通知 | 用量門檻、重置提醒，以及第一次縮到系統匣時的提示，只在本機顯示 |
| 連到的網址 | 自動檢查更新（預設開啟，可在「設定」關閉）：啟動 30 秒後與每 6 小時，以 HTTPS 讀取本專案 GitHub Releases 的版本資訊（`github.com`），Windows 有新版時再下載安裝檔（下載會轉址到 GitHub 的檔案主機，例如 `objects.githubusercontent.com`）；GitHub 會看到一般的下載請求（IP 位址等）。除此之外程式不發出網路請求：畫面的 CSP 只允許本機資源（開發模式另允許熱更新用的 `ws://localhost`，安裝版沒有），字型隨程式打包。`claude` CLI 查詢用量時會以你既有的登入連到 Anthropic，這是 Claude Code 本身的行為；`codex login status` 與 `codex app-server` 讀取額度時以你既有的登入連到 OpenAI，這是 Codex CLI 本身的行為；`agy usage` 讀取額度時以你既有的登入連到 Google，這是 Antigravity CLI 本身的行為。點「官方說明」連結時，以預設瀏覽器開啟 support.claude.com、developers.openai.com、blog.google；點儀表板底部「版本紀錄」時開啟本專案的 GitHub Releases 頁 |
| 送出的資料 | 無：檢查更新只下載，不上傳任何內容 |
| 更新的安全性 | 新版安裝檔必須符合同一個 Release 的 `latest.yml` 所記錄的 SHA-512 才會安裝；因沒有程式碼簽章，安全性取決於 GitHub 儲存庫與 Release 未被竄改 |
| 需要的權限 | 不需要系統管理員權限；Windows 預設安裝在使用者資料夾 |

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
| `npm run start` | 建置後以建置產物啟動，用來確認打包前的畫面與行為（非安裝版，開機自動啟動不生效） |

### 打包安裝檔

| 指令 | 用途 |
|------|------|
| `npm run dist:win` | 產生 Windows 安裝檔到 `dist/`，可在 Windows 上直接執行 |
| `npm run dist:mac` | 產生 macOS dmg（Apple 晶片與 Intel 各一個），**只能在 Mac 上執行**；沒有 Mac 時改用「[CI / CD 與部署](#ci--cd-與部署)」的自動建置 |

### 檢查與測試

| 指令 | 用途 |
|------|------|
| `npm run typecheck` | **推送前必跑**。檢查畫面（含 `.vue`）與主程序／preload 兩邊的型別 |
| `npm test` | **推送前必跑**。執行 `tests/` 下所有單元測試 |
| `npm run icons` | 重新產生 `resources/` 的系統匣與應用程式圖示，修改圖示造型後才需要 |

## 專案結構

```text
.
├── .github/workflows/       # GitHub Actions（見「CI / CD 與部署」）
├── .types/                  # 全域型別宣告（window.quotaApi）
├── docs/images/             # README 使用的截圖
├── CLAUDE.md                # 給 AI Agent（Claude Code）的專案說明、常用指令與安全規則
├── resources/               # 圖示（由 npm run icons 產生，請勿手改）與 Windows 安裝程式的自訂腳本 installer.nsh
├── scripts/                 # 開發用腳本，不會打包進程式
├── src/
│   ├── main/                # Electron 主程序：偵測工具、排程同步、通知、視窗與系統匣
│   │   ├── lib/             # 與作業系統互動的底層封裝（執行外部指令）
│   │   ├── providers/       # 每個 AI 工具一支，負責偵測安裝、登入與讀取用量
│   │   ├── services/        # 有狀態的服務（設定存取、同步、提醒、自動更新）
│   │   └── utils/           # 純函式，主要是 CLI 輸出解析，皆有單元測試
│   ├── preload/             # 以 contextBridge 提供畫面可呼叫的 API，不放邏輯
│   ├── renderer/            # Vue 畫面；儀表板與系統匣面板共用同一份程式，以路由區分
│   │   └── src/assets/styles/  # 全域樣式與設計 token（見「核心機制」）
│   └── shared/              # 主程序與畫面共用的型別、IPC 頻道與官方額度規則
├── tests/                   # 單元測試，目錄對應 src/main 與 src/renderer
├── out/                     # 建置產物（不進版控）
├── dist/                    # 安裝檔輸出（不進版控）
├── electron-builder.yml     # 安裝檔打包設定（Windows／macOS）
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
| `tests/main/` | Claude `/usage` 與 `auth status`、Codex `account/rateLimits/read`、`agy usage --json` 的輸出解析（含實際取得的輸出）、重置時間轉換（跨年、12am／12pm、無效時間）、設定驗證、提醒去重與時間窗、JSON-RPC 請求（錯誤回應、程序提前結束、逾時）、外部連結白名單、尋找執行檔（不搜尋工作目錄、略過相對路徑、Windows 只接受 `.exe`／`.cmd`／`.bat`） |
| `tests/renderer/` | 倒數與時間格式、用量顏色門檻、20 格用量條亮格數、額度名稱縮寫 |

**尚未覆蓋**：Vue 元件、IPC、視窗與系統匣行為、實際呼叫 CLI 的 provider，目前以手動啟動確認。

## CI / CD 與部署

推送版本 tag 時，`.github/workflows/release.yml` 會自動建置並發布安裝檔：

| 階段 | 執行環境 | 內容 | 失敗時 |
|------|----------|------|--------|
| build（Windows） | `windows-latest` | 確認 tag 與 `package.json` 版本一致 → 型別檢查 → 單元測試 → `dist:win` | 不會發布 |
| build（macOS） | `macos-latest` | 確認 tag 與 `package.json` 版本一致 → 型別檢查 → 單元測試 → `dist:mac` | 不會發布 |
| release | `ubuntu-latest` | 兩個平台都成功後，產生 `SHA256SUMS.txt`，建立 GitHub Release 並上傳安裝檔與自動更新需要的 `latest*.yml`、`.blockmap`、macOS `.zip`，發布說明由 commit 自動產生 | — |

發布新版本（先把 `package.json` 的 `version` 改成同一個版本號並推上去；安裝檔檔名、程式顯示的版本與自動更新判斷都讀這個值，tag 不一致時流程會直接失敗）：

```bash
git tag v0.1.0
git push origin v0.1.0
```

一般推送到 `main` 不會觸發任何流程，也沒有人工審核關卡；tag 推上去就會公開發布。

workflow 的安全設定：預設權限唯讀，只有 release 階段可寫入 repo；所有 Actions 鎖定 commit SHA；tag 名稱經環境變數傳入，不直接嵌進 shell 指令。

## 核心機制

### 主程序與畫面的分工

畫面不能直接執行指令或讀檔，所有動作都經由 preload 的 `window.quotaApi`（定義在 `src/shared/types/api/ipc.types.ts`）交給主程序。主程序先確認 IPC 來自程式自己的頁面（安裝版只認打包內的 `index.html`），視窗也只能導覽到這個頁面；畫面送來的資料一律重新驗證：設定經 `sanitizeSettings` 過濾，外部連結只開啟 `EXTERNAL_LINK_HOST_LIST` 內的 https 網址。安裝版另以 Electron Fuses 關閉 `ELECTRON_RUN_AS_NODE`、`NODE_OPTIONS` 與除錯參數，並啟用 asar 完整性檢查（見 `electron-builder.yml`）。

### 工具狀態

每次同步，每個工具會得到一個狀態，畫面依狀態決定顯示方式：

| 狀態 | 畫面標籤 | 條件 | 畫面 |
|------|------|------|------|
| `live` | LIVE | 讀到用量 | 用量條與重置倒數 |
| `offline` | OFFLINE | 已安裝但讀不到用量 | 警告提示 + 官方規則（用量顯示「—」） |
| `signedOut` | SIGNED OUT | 已安裝、未登入 | 登入指令 + 重新偵測 |
| `notFound` | NOT FOUND | 未安裝 | 虛線卡片，不提醒、不計入「最需注意」 |
| `paused` | PAUSED | 使用者關閉監控 | 不顯示卡片，只在「監控的工具」列出；全部關閉時系統匣顯示「所有工具都已關閉監控」 |

儀表板與系統匣使用同一組標籤。頂部「來源連線」與「上次偵測」的時間：一分鐘內顯示「剛剛」、一小時內顯示「N 分鐘前」，更久以前顯示時刻（非今天會加上日期）。

### 同步與提醒

主程序每 30 秒檢查一次：到了同步間隔，或有額度已過重置時間，就重新同步。提醒以「工具 + 額度 + 重置時間」為鍵去重，同一個週期不會重複通知；電腦睡眠超過 10 分鐘才醒來時，不補發「已重置」通知。

### 外觀與樣式

外觀模式由主程序的 `nativeTheme.themeSource` 控制，畫面只跟隨 `prefers-color-scheme`，所以兩個視窗會同步切換。顏色、字級、間距都定義在 `abstracts/_tokens.scss`，由 `base/_root.scss` 輸出成 `--custom-` 開頭的 CSS 變數，元件內不寫死顏色。

## 已知限制

| 項目 | 現況 |
|------|------|
| Codex 用量 | 透過 `codex app-server` 的 `account/rateLimits/read` 讀取（codex-cli 0.174.0 實測，不送出對話、不耗用額度、不留下對話紀錄）。這個服務官方標示為實驗性，Codex 改版後可能失效，屆時退回顯示官方規則。只用 Free 方案驗證過（一個 30 天期間）；Plus／Pro 的 5 小時與每週額度依協定定義推測 |
| Antigravity 用量 | 以 `agy usage --json` 讀取各模型群組的剩餘比例與重置時間（agy 1.5.25 實測，查詢不耗用額度）。只用 Free 方案驗證過（只有 Gemini 每週額度）；AI Pro／Ultra 的 5 小時與 Claude／GPT 額度依 JSON 結構推測，名稱不符時會沿用 agy 回傳的群組名稱。方案名稱 agy 沒有回報，顯示「方案未知」。只裝 IDE、沒有 `agy` 時只能偵測是否安裝 |
| 程式碼簽章 | 沒有購買憑證：Windows 未簽章、macOS 只有 ad-hoc 簽章且未經 Apple 公證，第一次開啟會被系統警告（處理方式見「[安裝](#使用方式)」） |
| 自動更新（macOS） | 沒有 Apple Developer ID 簽章，系統不允許自動安裝，只能通知後手動下載 |
| 自動更新（Windows） | 安裝檔未簽章，只以 SHA-512 確認檔案完整；在加入此功能前自行打包安裝的版本不會自動更新，需手動安裝一次 |
| 通知去重 | 「同一週期只通知一次」的紀錄存在記憶體，程式重啟後同一週期可能再通知一次 |
| macOS | 程式碼已處理選單列 Template 圖示與 GUI 程式的 PATH，但只在 Windows 上實際執行過；開機自動啟動時是否會略過儀表板，依 macOS 版本而定 |
| 開機自動啟動 | 只在安裝版生效，`npm run dev` 下切換開關不會註冊到系統 |
| Antigravity CLI 的 log | `agy` 每執行一次就在 `~/.gemini/antigravity-cli/log/` 新增一個 log 檔，這是 CLI 本身的行為，本程式不會清理；每 5 分鐘同步一天約 288 個，可自行刪除舊檔或在「設定」調低同步頻率 |

## 疑難排解

| 症狀 | 原因 | 處理 |
|------|------|------|
| `npm run dev` 出現 Electron failed to install correctly | Electron 執行檔是安裝後才下載，下載中斷時不會報錯 | 執行 `node node_modules/electron/install.js` |
| Claude 顯示 NOT FOUND，但終端機能執行 `claude` | 從開始選單／Finder 啟動的程式 PATH 較少 | 確認 `claude` 位於 `src/main/lib/command-runner.ts` 補上的常見路徑之一 |
| Claude 顯示 OFFLINE「無法解析 /usage 的輸出」 | Claude Code 改了 `/usage` 的顯示格式 | 依新格式更新 `parse-claude-output.ts` 的規則，並補一筆測試 |
| 設定想恢復預設 | 設定存在使用者資料夾的 `settings.json` | 結束程式後刪除 Windows `%APPDATA%\AI Quota Monitor\settings.json`（macOS 為 `~/Library/Application Support/AI Quota Monitor/settings.json`） |
| 開機自動啟動的開關打開了，但沒有效果 | 開發模式不會註冊；或使用者在工作管理員「啟動應用程式」中停用了 | 用安裝版測試；程式啟動時會以系統實際狀態為準，開關會自動同步 |
| 關掉視窗後程式還在 | 設計如此，關閉只會縮到系統匣 | 系統匣圖示右鍵 →「結束程式」 |

## 技術棧

| 技術 | 選用原因 |
|------|----------|
| Electron | 同一份程式支援 Windows 系統匣與 macOS 選單列，並能執行本機 CLI；開發機未安裝 Rust，因此不選 Tauri |
| electron-vite | 以 Vite 同時建置主程序、preload 與畫面，開發時畫面即時更新 |
| Vue 3 + Pinia + Vue Router | 儀表板與系統匣面板共用元件與狀態，以 hash 路由區分視窗 |
| TypeScript | 主程序與畫面共用型別（`src/shared`），IPC 兩端的資料格式由編譯器檢查 |
| Vitest | 與 Vite 共用設定，直接測試 CLI 解析等純函式 |
| electron-builder | 一份設定產生 Windows 安裝程式與 macOS dmg，支援不使用付費憑證的 ad-hoc 簽章 |
| electron-updater | 與 electron-builder 搭配，直接讀 GitHub Releases 的版本資訊，支援差異下載，不需要自架更新伺服器 |
| GitHub Actions | 沒有 Mac 也能建置 macOS 安裝檔，並與 Windows 版一起發布到 Releases |
| @fontsource | 字型隨程式打包，離線也能正確顯示 |

## 開發過程

**使用的 AI Agent**：全程使用 Claude Code（Claude Opus 5.5）。先用 Claude Design 繪製設計稿並以 Artifact 分享確認，再由 Claude Code 實作、測試、打包與撰寫文件。

**流程**：需求討論 → 設計稿（系統匣、儀表板、各種狀態）→ 可行性測試 → 實作與單元測試 → 實際啟動截圖驗證 → 打包與自動發布。

### 遇到的問題與 AI 協助解決的方式

| 問題 | 怎麼發現 | 怎麼解決 |
|------|----------|----------|
| 不確定能不能取得用量 | 開發前先請 AI 做可行性測試 | 實際執行 `claude -p "/usage"`，實測能讀到 5 小時與每週用量、約 1.5 秒完成且不耗用額度（以當時的 Claude Code 版本為準），才開始開發；用量來源選擇呼叫 CLI，而不是解析本機紀錄檔 |
| 讀不到用量的工具要怎麼顯示 | 設計討論 | 一度加入「手動輸入用量」，後來評估不實用而刪除；改成「無法自動讀取」提示 + 官方規則，並區分未登入、未安裝、無法讀取三種狀態，各自給出下一步 |
| 設計稿的可讀性 | 逐輪檢視設計稿 | 依回饋提高「重新偵測」按鈕對比、統一系統匣與儀表板的用量條格數與高度、勾選框改成開關、修正下拉選單箭頭位置 |
| Git Bash 把 `/usage` 轉成檔案路徑 | 可行性測試時指令失敗 | 程式改用 spawn 直接執行 CLI、不經 Git Bash，避開路徑轉換；只有 Windows 的 `.cmd` 交給 `cmd.exe` |
| 時間解析錯誤 | AI 撰寫的單元測試失敗 | 測試抓到不存在的「13pm」被當成下午 1 點，修正為只接受 1–12 點 |
| 每次同步都留下 Claude 對話紀錄 | 撰寫本節「資料與權限」時實際查證 | 發現每次 `claude -p` 都會在 `~/.claude/projects` 新增紀錄（每 5 分鐘一筆），改加 `--no-session-persistence` 並驗證不再產生 |
| Codex 沒有可非互動讀取用量的指令 | 實作 Codex 時查 `codex --help` | 從 `codex app-server generate-json-schema` 匯出的協定定義找到唯讀的 `account/rateLimits/read`，實測確認不耗用額度、不留對話紀錄，且關閉 stdin 後服務會自行結束；協定中會改變帳號狀態的方法一律不呼叫 |
| Windows 執行 `.cmd` 出現 DEP0190 安全性警告 | 實際啟動 App 時的主控台輸出 | 改由 `cmd.exe` 執行，參數交給 Node 處理引號 |
| 框架選擇 | AI 檢查開發環境 | 開發機沒有 Rust，無法使用 Tauri，改用 Electron；同一份程式即可支援 Windows 與 macOS |
| 沒有 Mac 也要產生 macOS 安裝檔 | 規劃打包時 | 用 GitHub Actions 在 macOS 機器上建置，不購買憑證，改用 ad-hoc 簽章並在 README 說明首次開啟方式 |
| 確認畫面是否符合設計 | 型別檢查與測試無法看出畫面問題 | 請 Claude Code 撰寫臨時腳本（未納入儲存庫）啟動 App 並自動截圖暗色、亮色，逐張對照設計稿 |
| 資安審查發現的問題 | 請 Claude Code 以資安角度檢查整個儲存庫與所有 commit 歷史 | 沒有發現機密資料；修正兩處：尋找執行檔原本用 `where.exe`，會先搜尋工作目錄，改成程式自己只在 PATH 的絕對路徑中尋找，系統程式也改用完整路徑執行；README 的 updater 路徑因跳脫字元少了反斜線，已修正並補上各家 CLI 自行寫入 log、連到 Google 等說明 |

## 相關文件

| 文件 | 連結 |
|------|------|
| AI Agent 專案說明 | [CLAUDE.md](./CLAUDE.md)：專案目標、常用指令、架構與安全規則 |
| 設計稿 | [Claude Design 畫布](https://claude.ai/artifact/8df4HLBQUkQ9TsndfZKKqH)（需登入） |
| Claude 額度說明 | [What is the Max plan?](https://support.claude.com/en/articles/11049741-what-is-the-max-plan) |
| Codex 額度說明 | [Codex Pricing](https://developers.openai.com/codex/pricing) |
| Antigravity 額度說明 | [Antigravity rate limits](https://blog.google/feed/new-antigravity-rate-limits-pro-ultra-subsribers/) |
