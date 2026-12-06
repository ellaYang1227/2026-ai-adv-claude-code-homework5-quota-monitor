/** 用量顏色等級 */
export const UsageTone = {
  Idle: 'idle',
  Accent: 'accent',
  Warn: 'warn',
  Crit: 'crit',
} as const;
export type UsageTone = (typeof UsageTone)[keyof typeof UsageTone];

export const METER_SEGMENT_COUNT = 20;

/**
 * 依用量決定顏色：≥90% 危險、≥75% 警告，其餘為主色；沒有數值時為 idle
 * @param usedPercent - 已用百分比
 * @returns 顏色等級
 */
export const getUsageTone = (usedPercent: number | null): UsageTone => {
  if (usedPercent === null) return UsageTone.Idle;
  if (usedPercent >= 90) return UsageTone.Crit;
  if (usedPercent >= 75) return UsageTone.Warn;
  return UsageTone.Accent;
};

/**
 * 計算分段用量條要亮幾格；只要有用量至少亮 1 格
 * @param usedPercent - 已用百分比
 * @param segmentCount - 總格數
 * @returns 亮起的格數
 * @example
 * getLitSegmentCount(62) // 12
 * getLitSegmentCount(1)  // 1
 */
export const getLitSegmentCount = (usedPercent: number | null, segmentCount = METER_SEGMENT_COUNT): number => {
  if (usedPercent === null || usedPercent <= 0) return 0;
  const litCount = Math.round((Math.min(usedPercent, 100) / 100) * segmentCount);
  return Math.max(1, litCount);
};

/**
 * 用量的顯示文字
 * @param usedPercent - 已用百分比
 * @returns 例如「62%」；沒有數值時為「—」
 */
export const formatPercent = (usedPercent: number | null): string =>
  usedPercent === null ? '—' : `${Math.round(usedPercent)}%`;
