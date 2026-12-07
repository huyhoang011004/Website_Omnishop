import { BadRequestException, Injectable, PipeTransform } from '@nestjs/common';
import { Types } from 'mongoose';

/**
 * Kiểm tra tham số route phải là MongoDB ObjectId hợp lệ (24 ký tự hex), tránh CastError 500.
 */
@Injectable()
export class ParseObjectIdPipe implements PipeTransform<string, string> {
  transform(value: string): string {
    if (!value || !Types.ObjectId.isValid(value) || new Types.ObjectId(value).toString() !== value) {
      throw new BadRequestException(`ID không hợp lệ: "${value}"`);
    }
    return value;
  }
}
