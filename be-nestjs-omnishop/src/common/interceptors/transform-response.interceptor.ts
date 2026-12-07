import { CallHandler, ExecutionContext, Injectable, NestInterceptor } from '@nestjs/common';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';

export interface ApiResponseEnvelope<T> {
  success: boolean;
  message?: string;
  data?: T;
}

function hasSuccessFlag(value: unknown): value is Record<string, unknown> & { success: boolean } {
  return (
    typeof value === 'object' &&
    value !== null &&
    'success' in value &&
    typeof (value as { success: unknown }).success === 'boolean'
  );
}

/**
 * Chuẩn hóa response thành công về dạng { success: true, message?, data? }.
 * Không bọc đôi nếu handler đã trả về object có sẵn trường `success`.
 */
@Injectable()
export class TransformResponseInterceptor<T> implements NestInterceptor<T, unknown> {
  intercept(_context: ExecutionContext, next: CallHandler<T>): Observable<unknown> {
    return next.handle().pipe(
      map((payload: T) => {
        if (hasSuccessFlag(payload)) {
          return payload;
        }
        return {
          success: true,
          data: payload,
        };
      }),
    );
  }
}
