const VN_TIMEZONE = 'Asia/Ho_Chi_Minh';
const VN_OFFSET_MS = 7 * 60 * 60 * 1000;

interface VnDateParts {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
}

const vnFormatter = new Intl.DateTimeFormat('en-GB', {
  timeZone: VN_TIMEZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hour12: false,
});

function extractVnParts(date: Date): VnDateParts {
  const parts = vnFormatter.formatToParts(date);
  const map: Record<string, number> = {};
  for (const part of parts) {
    if (part.type !== 'literal') {
      map[part.type] = Number(part.value);
    }
  }
  return {
    year: map.year,
    month: map.month,
    day: map.day,
    hour: map.hour === 24 ? 0 : map.hour,
    minute: map.minute,
    second: map.second,
  };
}

function pad2(value: number): string {
  return String(value).padStart(2, '0');
}

/**
 * Trả về Date hiện tại (UTC instant) hoặc theo mốc truyền vào.
 */
export function getVnNow(baseDate: Date = new Date()): Date {
  return new Date(baseDate.getTime());
}

/**
 * Lấy năm hiện tại theo múi giờ Asia/Ho_Chi_Minh, không phụ thuộc TZ của server.
 */
export function getVnYear(date: Date = new Date()): number {
  return extractVnParts(date).year;
}

/**
 * Lấy giờ hiện tại theo múi giờ Asia/Ho_Chi_Minh (0-23), không phụ thuộc TZ của server.
 */
export function getVnHour(date: Date = new Date()): number {
  return extractVnParts(date).hour;
}

/**
 * Lấy khoảng thời gian đầu ngày (00:00:00.000+07:00) và cuối ngày (23:59:59.999+07:00)
 * theo lịch Việt Nam dưới dạng Date UTC chính xác.
 */
export function getVnDayRange(date: Date = new Date()): { start: Date; end: Date } {
  const { year, month, day } = extractVnParts(date);
  const startUtcMs = Date.UTC(year, month - 1, day, 0, 0, 0, 0) - VN_OFFSET_MS;
  const endUtcMs = Date.UTC(year, month - 1, day, 23, 59, 59, 999) - VN_OFFSET_MS;
  return {
    start: new Date(startUtcMs),
    end: new Date(endUtcMs),
  };
}

/**
 * Định dạng YYYYMMDDHHmmss theo múi giờ Asia/Ho_Chi_Minh cho cổng thanh toán VNPay.
 */
export function formatVnPayDate(date: Date = new Date()): string {
  const { year, month, day, hour, minute, second } = extractVnParts(date);
  return `${year}${pad2(month)}${pad2(day)}${pad2(hour)}${pad2(minute)}${pad2(second)}`;
}

/**
 * Chuyển chuỗi YYYY-MM-DD sang khoảng đầu/cuối ngày theo múi giờ +07:00.
 */
export function parseVnDateRange(
  startDateStr: string,
  endDateStr: string,
): { startDate: Date; endDate: Date } {
  return {
    startDate: new Date(`${startDateStr}T00:00:00.000+07:00`),
    endDate: new Date(`${endDateStr}T23:59:59.999+07:00`),
  };
}

/**
 * Tính khoảng thời gian (day/week/month/year) theo múi giờ Asia/Ho_Chi_Minh,
 * không phụ thuộc TZ của server.
 */
export function getVnPeriodRange(
  period: string,
  baseDate: Date = new Date(),
): { startDate: Date; endDate: Date } {
  const { year, month, day } = extractVnParts(baseDate);
  let startUtcMs: number;

  switch (period) {
    case 'day':
      startUtcMs = Date.UTC(year, month - 1, day, 0, 0, 0, 0) - VN_OFFSET_MS;
      break;
    case 'week': {
      const vnDayIndex = new Date(Date.UTC(year, month - 1, day)).getUTCDay();
      const diffToMonday = vnDayIndex === 0 ? 6 : vnDayIndex - 1;
      startUtcMs = Date.UTC(year, month - 1, day - diffToMonday, 0, 0, 0, 0) - VN_OFFSET_MS;
      break;
    }
    case 'year':
      startUtcMs = Date.UTC(year, 0, 1, 0, 0, 0, 0) - VN_OFFSET_MS;
      break;
    case 'month':
    default:
      startUtcMs = Date.UTC(year, month - 1, 1, 0, 0, 0, 0) - VN_OFFSET_MS;
      break;
  }

  return {
    startDate: new Date(startUtcMs),
    endDate: new Date(baseDate.getTime()),
  };
}
