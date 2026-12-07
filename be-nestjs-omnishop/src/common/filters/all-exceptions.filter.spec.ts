import { jest } from '@jest/globals';
import { ArgumentsHost, BadRequestException, HttpStatus } from '@nestjs/common';
import { Error as MongooseError } from 'mongoose';
import { AllExceptionsFilter } from './all-exceptions.filter';

describe('AllExceptionsFilter', () => {
  let filter: AllExceptionsFilter;
  let mockJson: jest.Mock;
  let mockStatus: jest.Mock;
  let mockHost: ArgumentsHost;

  beforeEach(() => {
    filter = new AllExceptionsFilter();
    mockJson = jest.fn();
    mockStatus = jest.fn().mockReturnValue({ json: mockJson });
    mockHost = {
      switchToHttp: () => ({
        getResponse: () => ({ status: mockStatus }),
      }),
    } as unknown as ArgumentsHost;
  });

  it('xử lý HttpException với validation array message', () => {
    const exception = new BadRequestException(['Email không hợp lệ', 'Mật khẩu quá ngắn']);
    filter.catch(exception, mockHost);

    expect(mockStatus).toHaveBeenCalledWith(HttpStatus.BAD_REQUEST);
    expect(mockJson).toHaveBeenCalledWith({
      success: false,
      statusCode: HttpStatus.BAD_REQUEST,
      message: 'Email không hợp lệ',
      errors: ['Email không hợp lệ', 'Mật khẩu quá ngắn'],
    });
  });

  it('xử lý Mongoose CastError thành 400', () => {
    const exception = new MongooseError.CastError('ObjectId', 'abc', '_id');
    filter.catch(exception, mockHost);

    expect(mockStatus).toHaveBeenCalledWith(HttpStatus.BAD_REQUEST);
    expect(mockJson).toHaveBeenCalledWith(
      expect.objectContaining({
        success: false,
        statusCode: HttpStatus.BAD_REQUEST,
      }),
    );
  });

  it('xử lý MongoDB duplicate key 11000 thành 409', () => {
    const exception = { code: 11000, keyValue: { email: 'a@b.com' } };
    filter.catch(exception, mockHost);

    expect(mockStatus).toHaveBeenCalledWith(HttpStatus.CONFLICT);
    expect(mockJson).toHaveBeenCalledWith({
      success: false,
      statusCode: HttpStatus.CONFLICT,
      message: 'Giá trị trùng lặp cho: email',
    });
  });

  it('xử lý Mongoose ValidationError thành 400', () => {
    const validationError = new MongooseError.ValidationError();
    validationError.addError(
      'name',
      new MongooseError.ValidatorError({ message: 'Vui lòng nhập tên', path: 'name' }),
    );
    filter.catch(validationError, mockHost);

    expect(mockStatus).toHaveBeenCalledWith(HttpStatus.BAD_REQUEST);
    expect(mockJson).toHaveBeenCalledWith({
      success: false,
      statusCode: HttpStatus.BAD_REQUEST,
      message: 'Vui lòng nhập tên',
      errors: ['Vui lòng nhập tên'],
    });
  });
});
