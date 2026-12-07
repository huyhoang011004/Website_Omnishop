export interface ApiErrorPayload {
  message?: string | string[];
  error?: string;
}

export class HttpError extends Error {
  public readonly status: number;
  public readonly data?: unknown;

  constructor(message: string, status: number, data?: unknown) {
    super(message);
    this.name = 'HttpError';
    this.status = status;
    this.data = data;
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

export function extractErrorMessage(
  err: unknown,
  fallback = 'Đã xảy ra lỗi không xác định. Vui lòng thử lại.',
): string {
  if (err instanceof HttpError) {
    if (isRecord(err.data)) {
      const msg = err.data.message;
      if (Array.isArray(msg) && msg.length > 0 && typeof msg[0] === 'string') {
        return msg.join(', ');
      }
      if (typeof msg === 'string' && msg.trim().length > 0) {
        return msg;
      }
      if (typeof err.data.error === 'string' && err.data.error.trim().length > 0) {
        return err.data.error;
      }
    }
    return err.message || fallback;
  }

  if (err instanceof Error) {
    return err.message || fallback;
  }

  if (typeof err === 'string' && err.trim().length > 0) {
    return err;
  }

  if (isRecord(err) && typeof err.message === 'string' && err.message.trim().length > 0) {
    return err.message;
  }

  return fallback;
}
