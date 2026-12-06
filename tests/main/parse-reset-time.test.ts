import { describe, expect, it } from 'vitest';
import { parseResetTime } from '../../src/main/utils/parse-reset-time';

const toLocal = (iso: string | null): string => {
  if (iso === null) return 'null';
  const date = new Date(iso);
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
};

describe('parseResetTime', () => {
  const now = new Date(2026, 11, 6, 14, 0);

  it('解析含分鐘的日期時間，並忽略括號內的時區', () => {
    expect(toLocal(parseResetTime('Dec 6, 4:20pm (Asia/Taipei)', now))).toBe('2026-12-06 16:20');
  });

  it('解析只有整點的時間', () => {
    expect(toLocal(parseResetTime('Dec 10, 11am (Asia/Taipei)', now))).toBe('2026-12-10 11:00');
  });

  it('12am 與 12pm 分別是午夜與中午', () => {
    expect(toLocal(parseResetTime('Dec 7, 12am', now))).toBe('2026-12-07 00:00');
    expect(toLocal(parseResetTime('Dec 7, 12pm', now))).toBe('2026-12-07 12:00');
  });

  it('年底看到一月的日期，推算為明年', () => {
    expect(toLocal(parseResetTime('Jan 2, 9am', new Date(2026, 11, 30, 10)))).toBe('2027-01-02 09:00');
  });

  it('剛過去不久的時間仍算今年，不會跳到明年', () => {
    expect(toLocal(parseResetTime('Dec 6, 1pm', now))).toBe('2026-12-06 13:00');
  });

  it('只有時間時：還沒到就是今天，已過就是明天', () => {
    expect(toLocal(parseResetTime('4:20pm', now))).toBe('2026-12-06 16:20');
    expect(toLocal(parseResetTime('9am', now))).toBe('2026-12-07 09:00');
  });

  it('支援「at」寫法與完整月份名稱', () => {
    expect(toLocal(parseResetTime('December 6 at 4:20pm', now))).toBe('2026-12-06 16:20');
  });

  it('無法解析的文字回傳 null', () => {
    expect(parseResetTime('', now)).toBeNull();
    expect(parseResetTime('soon', now)).toBeNull();
    expect(parseResetTime('Foo 6, 4pm', now)).toBeNull();
    expect(parseResetTime('Dec 6, 13pm', now)).toBeNull();
  });
});
