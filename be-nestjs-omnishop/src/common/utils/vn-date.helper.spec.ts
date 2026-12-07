import { formatVnPayDate, getVnDayRange, getVnHour, getVnNow } from './vn-date.helper';

describe('vn-date.helper (TZ-independent Asia/Ho_Chi_Minh)', () => {
  it('getVnNow trả về bản sao Date đúng timestamp', () => {
    const fixed = new Date('2026-12-06T17:30:00.000Z');
    expect(getVnNow(fixed).getTime()).toBe(fixed.getTime());
  });

  it('getVnHour tính đúng giờ Việt Nam (+7) dù server chạy TZ=UTC', () => {
    // 17:30 UTC -> 00:30 ngày hôm sau ở VN
    const utcLateNight = new Date('2026-12-06T17:30:00.000Z');
    expect(getVnHour(utcLateNight)).toBe(0);

    // 01:15 UTC -> 08:15 sáng ở VN
    const utcMorning = new Date('2026-12-06T01:15:00.000Z');
    expect(getVnHour(utcMorning)).toBe(8);
  });

  it('getVnDayRange trả về 00:00:00+07:00 đến 23:59:59.999+07:00 của ngày VN', () => {
    // 2026-12-06T18:00:00Z là 2026-12-07 01:00:00 +07:00
    const date = new Date('2026-12-06T18:00:00.000Z');
    const { start, end } = getVnDayRange(date);

    expect(start.toISOString()).toBe('2026-12-06T17:00:00.000Z');
    expect(end.toISOString()).toBe('2026-12-07T16:59:59.999Z');
  });

  it('formatVnPayDate xuất đúng định dạng YYYYMMDDHHmmss theo giờ VN', () => {
    const date = new Date('2026-12-06T17:05:09.000Z');
    // 17:05:09 UTC = 2026-12-07 00:05:09 +07:00
    expect(formatVnPayDate(date)).toBe('20261207000509');
  });
});
