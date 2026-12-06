/**
 * 把 CLI 回傳的方案代碼轉成顯示名稱
 * @param planTier - 方案代碼，例如 `pro`、`max_5x`
 * @returns 顯示名稱；沒有代碼時回傳 null
 * @example
 * formatPlanName('pro')    // 'Pro'
 * formatPlanName('max_5x') // 'Max 5x'
 * formatPlanName(null)     // null
 */
export const formatPlanName = (planTier: string | null): string | null => {
  if (planTier === null || planTier.trim() === '') return null;
  return planTier
    .trim()
    .split(/[_\s-]+/)
    .map((word) => (/^\d/.test(word) ? word.toLowerCase() : word.charAt(0).toUpperCase() + word.slice(1).toLowerCase()))
    .join(' ');
};
