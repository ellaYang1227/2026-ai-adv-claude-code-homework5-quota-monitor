const MONTH_INDEX: Record<string, number> = {
  jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5,
  jul: 6, aug: 7, sep: 8, oct: 9, nov: 10, dec: 11,
};

const HALF_DAY_MS = 12 * 60 * 60 * 1000;

// 例：「Dec 6, 4:20pm」「Dec 10, 11am」「Dec 6 at 4:20pm」「4:20pm」
const RESET_TIME_PATTERN = /^(?:([A-Za-z]{3})[A-Za-z]*\.?\s+(\d{1,2}),?\s*)?(?:at\s+)?(?:(\d{1,2})(?::(\d{2}))?\s*(am|pm))?$/i;

/**
 * 解析 CLI 顯示的重置時間文字，轉成 ISO 時間字串
 * @param text - CLI 顯示的文字，括號內的時區會被忽略（CLI 使用的就是本機時區）
 * @param now - 目前時間，用來推算年份（例如 12 月看到「Jan 2」代表明年）
 * @returns ISO 時間字串；無法解析時回傳 null
 * @example
 * parseResetTime('Dec 6, 4:20pm (Asia/Taipei)', new Date(2026, 11, 6, 14)) // 2026-12-06 16:20 的 ISO 字串
 * parseResetTime('Jan 2, 9am', new Date(2026, 11, 30))                     // 2027-01-02 09:00 的 ISO 字串
 */
export const parseResetTime = (text: string, now: Date): string | null => {
  const cleanedText = text.replace(/\([^)]*\)/g, '').trim();
  const match = cleanedText.match(RESET_TIME_PATTERN);
  if (!match) return null;

  const [, monthText, dayText, hourText, minuteText, meridiem] = match;
  const hasDate = monthText !== undefined;
  const hasTime = hourText !== undefined;
  if (!hasDate && !hasTime) return null;

  const clockHour = hasTime ? Number(hourText) : 12;
  const minute = minuteText ? Number(minuteText) : 0;
  if (clockHour < 1 || clockHour > 12 || minute > 59) return null;
  const hour = hasTime ? (clockHour % 12) + (meridiem.toLowerCase() === 'pm' ? 12 : 0) : 0;

  if (!hasDate) {
    const candidate = new Date(now.getFullYear(), now.getMonth(), now.getDate(), hour, minute);
    if (candidate.getTime() < now.getTime()) candidate.setDate(candidate.getDate() + 1);
    return candidate.toISOString();
  }

  const month = MONTH_INDEX[monthText.toLowerCase()];
  const day = Number(dayText);
  if (month === undefined || day < 1 || day > 31) return null;

  const candidate = new Date(now.getFullYear(), month, day, hour, minute);
  if (candidate.getTime() < now.getTime() - HALF_DAY_MS) candidate.setFullYear(candidate.getFullYear() + 1);
  return candidate.toISOString();
};
