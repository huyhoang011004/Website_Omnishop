const VN_TIMEZONE = 'Asia/Ho_Chi_Minh';

export function formatVnDate(dateInput: string | Date | undefined | null): string {
  if (!dateInput) return '—';
  const date = dateInput instanceof Date ? dateInput : new Date(dateInput);
  if (Number.isNaN(date.getTime())) return '—';

  return new Intl.DateTimeFormat('vi-VN', {
    timeZone: VN_TIMEZONE,
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(date);
}

export function formatVnDateTime(dateInput: string | Date | undefined | null): string {
  if (!dateInput) return '—';
  const date = dateInput instanceof Date ? dateInput : new Date(dateInput);
  if (Number.isNaN(date.getTime())) return '—';

  return new Intl.DateTimeFormat('vi-VN', {
    timeZone: VN_TIMEZONE,
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(date);
}

export function toVnDateInputValue(dateInput: string | Date | undefined | null): string {
  if (!dateInput) return '';
  const date = dateInput instanceof Date ? dateInput : new Date(dateInput);
  if (Number.isNaN(date.getTime())) return '';

  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: VN_TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date);

  const year = parts.find((p) => p.type === 'year')?.value;
  const month = parts.find((p) => p.type === 'month')?.value;
  const day = parts.find((p) => p.type === 'day')?.value;

  if (!year || !month || !day) return '';
  return `${year}-${month}-${day}`;
}

export function parseVnDateStartOfDay(dateStr: string): Date {
  return new Date(`${dateStr}T00:00:00+07:00`);
}

export function parseVnDateEndOfDay(dateStr: string): Date {
  return new Date(`${dateStr}T23:59:59.999+07:00`);
}

export function getVnTodayStr(now: Date = new Date()): string {
  return toVnDateInputValue(now);
}

export function parseVnDateTimeLocal(dateTimeStr: string): Date {
  const trimmed = dateTimeStr.trim();
  if (!trimmed) return new Date(Number.NaN);
  if (/(Z|[+-]\d{2}:\d{2})$/i.test(trimmed)) {
    return new Date(trimmed);
  }
  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(trimmed)) {
    return new Date(`${trimmed}:00+07:00`);
  }
  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}$/.test(trimmed)) {
    return new Date(`${trimmed}+07:00`);
  }
  return new Date(trimmed);
}
