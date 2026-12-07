import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Response } from 'express';
import { Error as MongooseError } from 'mongoose';

interface MongoDuplicateError {
  code: number;
  keyValue?: Record<string, unknown>;
}

function isMongoDuplicateError(error: unknown): error is MongoDuplicateError {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    (error as { code: unknown }).code === 11000
  );
}

/**
 * Chuẩn hóa toàn bộ HttpException và lỗi Mongoose/MongoDB về định dạng JSON thống nhất.
 */
@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();

    let status = HttpStatus.INTERNAL_SERVER_ERROR;
    let message = 'Lỗi hệ thống nội bộ';
    let errors: string[] | undefined;

    if (exception instanceof HttpException) {
      status = exception.getStatus();
      const res = exception.getResponse();
      if (typeof res === 'string') {
        message = res;
      } else if (typeof res === 'object' && res !== null) {
        const resObj = res as Record<string, unknown>;
        if (Array.isArray(resObj.message)) {
          errors = resObj.message.map(String);
          message = errors[0] ?? 'Dữ liệu đầu vào không hợp lệ';
        } else if (typeof resObj.message === 'string') {
          message = resObj.message;
        }
      }
    } else if (exception instanceof MongooseError.CastError) {
      status = HttpStatus.BAD_REQUEST;
      message = `Giá trị không hợp lệ cho trường "${exception.path}"`;
    } else if (exception instanceof MongooseError.ValidationError) {
      status = HttpStatus.BAD_REQUEST;
      errors = Object.values(exception.errors).map((err) => err.message);
      message = errors[0] ?? 'Dữ liệu không hợp lệ';
    } else if (isMongoDuplicateError(exception)) {
      status = HttpStatus.CONFLICT;
      const fields = exception.keyValue ? Object.keys(exception.keyValue).join(', ') : 'dữ liệu';
      message = `Giá trị trùng lặp cho: ${fields}`;
    } else if (exception instanceof Error) {
      this.logger.error(exception.message, exception.stack);
    } else {
      this.logger.error('Unknown exception', String(exception));
    }

    response.status(status).json({
      success: false,
      statusCode: status,
      message,
      ...(errors ? { errors } : {}),
    });
  }
}
