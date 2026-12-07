const UNIT_MS: Record<string, number> = {
  s: 1000,
  m: 60 * 1000,
  h: 60 * 60 * 1000,
  d: 24 * 60 * 60 * 1000,
};

/**
 * Chuyển chuỗi thời lượng dạng "7d", "15m", "3600s" hoặc milliseconds sang số milliseconds.
 */
export function parseDurationMs(raw: string | undefined, fallbackMs: number): number {
  if (!raw) {
    return fallbackMs;
  }
  const trimmed = raw.trim().toLowerCase();
  const match = /^(\d+)\s*([smhd])?$/.exec(trimmed);
  if (!match) {
    return fallbackMs;
  }
  const amount = Number(match[1]);
  if (!Number.isFinite(amount) || amount <= 0) {
    return fallbackMs;
  }
  const unit = match[2];
  return unit ? amount * UNIT_MS[unit] : amount;
}
