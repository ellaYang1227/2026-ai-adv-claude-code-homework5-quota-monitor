import { ProviderId } from '../types/models/quota.model';

export interface QuotaRuleItem {
  title: string
  description: string
}

export interface QuotaRule {
  items: QuotaRuleItem[]
  linkText: string
  href: string
}

/** 整理自官方說明的時間，規則變動時要一起更新 */
export const QUOTA_RULES_REVISION = '2026.12';

/** 允許用外部瀏覽器開啟的網域 */
export const EXTERNAL_LINK_HOST_LIST = ['support.claude.com', 'developers.openai.com', 'blog.google'];

/** 各工具的官方額度計算方式 */
export const QUOTA_RULES: Record<ProviderId, QuotaRule> = {
  [ProviderId.Claude]: {
    linkText: '官方說明：What is the Max plan?',
    href: 'https://support.claude.com/en/articles/11049741-what-is-the-max-plan',
    items: [
      { title: '每 5 小時工作階段', description: '從該時段第一則訊息起算 5 小時，到期後重新計算。Claude.ai 與 Claude Code 共用同一額度。' },
      { title: '每週上限', description: '每個帳號有固定的每週重置時間，可在 Settings › Usage 查看下一次重置。' },
      { title: '方案倍數', description: 'Max 為 Pro 的 5 倍（5 小時與每週皆同）；Ultra 為 Pro 的 10 倍每週用量，已驗證帳號無 5 小時限制。' },
      { title: '模型子上限', description: 'Max 的 Fable 模型最多可用到每週上限的一半。' },
    ],
  },
  [ProviderId.Codex]: {
    linkText: '官方說明：Codex Pricing',
    href: 'https://developers.openai.com/codex/pricing',
    items: [
      { title: '每 5 小時視窗', description: 'Plus 與 Business 標準席位適用；官方以「每 5 小時可用的本機訊息數範圍」估算，依模型與任務大小變動。' },
      { title: '每週上限', description: '所有方案都疊加每週上限，官方未公布確切數字。' },
      { title: 'Pro 方案', description: '目前無 5 小時限制，只計每週上限；Pro 100 / 200 / 500 依序提供更多用量。' },
      { title: '額度用完', description: '可購買 credits 延續使用。CLI 輸入 /status 或到 Codex 設定的 Usage 頁查看。' },
    ],
  },
  [ProviderId.Antigravity]: {
    linkText: '官方說明：Antigravity rate limits',
    href: 'https://blog.google/feed/new-antigravity-rate-limits-pro-ultra-subsribers/',
    items: [
      { title: '每 5 小時刷新', description: 'AI Pro 與 Ultra 每 5 小時刷新額度，但累計到每週上限後，只能等每週重置。' },
      { title: '每週刷新', description: 'Free（與 AI Plus）只有每週刷新的額度。未用完的額度不會累積。' },
      { title: '分開的額度池', description: 'Gemini 模型與 Claude / GPT 模型各自計算，一邊用完不影響另一邊。' },
      { title: '超額', description: 'Pro / Ultra 可用 AI credits 超額使用；Overages 設為 Never 時則等待刷新。' },
    ],
  },
};
