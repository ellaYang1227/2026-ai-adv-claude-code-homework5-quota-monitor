const MINUTE_MS = 60 * 1000;
const HOUR_MS = 60 * MINUTE_MS;
const DAY_MS = 24 * HOUR_MS;

const pad = (value: number): string => String(value).padStart(2, '0');

const isSameDay = (a: Date, b: Date): boolean =>
  a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();

/**
 * 距離重置還有多久
 * @param resetsAt - 重置時間（ISO）；未知時為 null
 * @param now - 目前時間
 * @returns 例如「2 天 3 小時」「2 小時 14 分」「14 分」；已過重置時間回傳「重置中」
 * @example
 * formatCountdown('2026-12-06T08:20:00.000Z', new Date('2026-12-06T06:06:00.000Z')) // '2 小時 14 分'
 */
export const formatCountdown = (resetsAt: string | null, now: Date): string => {
  if (resetsAt === null) return '—';
  const remainingMs = Date.parse(resetsAt) - now.getTime();
  if (Number.isNaN(remainingMs)) return '—';
  if (remainingMs <= 0) return '重置中';

  const days = Math.floor(remainingMs / DAY_MS);
  const hours = Math.floor((remainingMs % DAY_MS) / HOUR_MS);
  const minutes = Math.max(1, Math.ceil((remainingMs % HOUR_MS) / MINUTE_MS));
  if (days > 0) return `${days} 天 ${hours} 小時`;
  if (hours > 0) return minutes === 60 ? `${hours + 1} 小時 0 分` : `${hours} 小時 ${minutes} 分`;
  return `${minutes} 分`;
};

/**
 * 重置時間的時鐘文字
 * @param resetsAt - 重置時間（ISO）；未知時為 null
 * @param now - 目前時間，用來判斷是否為今天
 * @returns 今天顯示「16:20」，其他日子顯示「12/10 11:00」
 */
export const formatResetClock = (resetsAt: string | null, now: Date): string => {
  if (resetsAt === null) return '—';
  const date = new Date(resetsAt);
  if (Number.isNaN(date.getTime())) return '—';
  const clock = `${pad(date.getHours())}:${pad(date.getMinutes())}`;
  return isSameDay(date, now) ? clock : `${date.getMonth() + 1}/${date.getDate()} ${clock}`;
};

/**
 * 上次同步距今多久
 * @param syncedAt - 上次同步時間（ISO）；尚未同步時為 null
 * @param now - 目前時間
 * @returns 一分鐘內「剛剛」、一小時內「3 分鐘前」；更久以前同 {@link formatResetClock}：今天「09:30」，其他日子「12/5 21:10」
 */
export const formatSyncedAgo = (syncedAt: string | null, now: Date): string => {
  if (syncedAt === null) return '尚未同步';
  const elapsedMs = now.getTime() - Date.parse(syncedAt);
  if (elapsedMs < MINUTE_MS) return '剛剛';
  if (elapsedMs < HOUR_MS) return `${Math.floor(elapsedMs / MINUTE_MS)} 分鐘前`;
  return formatResetClock(syncedAt, now);
};
