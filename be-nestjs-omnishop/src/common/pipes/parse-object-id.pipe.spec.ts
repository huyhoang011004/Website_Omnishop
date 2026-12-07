import { BadRequestException } from '@nestjs/common';
import { Types } from 'mongoose';
import { ParseObjectIdPipe } from './parse-object-id.pipe';

describe('ParseObjectIdPipe', () => {
  const pipe = new ParseObjectIdPipe();

  it('trả về ObjectId string khi hợp lệ', () => {
    const validId = new Types.ObjectId().toString();
    expect(pipe.transform(validId)).toBe(validId);
  });

  it('ném BadRequestException khi chuỗi không phải ObjectId', () => {
    expect(() => pipe.transform('invalid-id')).toThrow(BadRequestException);
    expect(() => pipe.transform('')).toThrow(BadRequestException);
    expect(() => pipe.transform('123456789012')).toThrow(BadRequestException);
  });
});
