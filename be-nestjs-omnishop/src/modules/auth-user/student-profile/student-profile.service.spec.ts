import { jest } from '@jest/globals';
import { BadRequestException, ConflictException, NotFoundException } from '@nestjs/common';
import { ValidationPipe } from '@nestjs/common';
import { Types } from 'mongoose';
import { MediaService } from '../../../common/utils/media.service';
import { UpdateStudentProfileDto } from './dto/student-profile.dto';
import { StudentProfileRepository } from './repositories/student-profile.repository';
import { HssvVerificationStatus } from './schemas/student-profile.schema';
import { StudentProfileService } from './student-profile.service';

describe('StudentProfileService', () => {
  let service: StudentProfileService;
  let repository: {
    findByUserId: jest.Mock<(...args: unknown[]) => Promise<unknown>>;
    findById: jest.Mock<(...args: unknown[]) => Promise<unknown>>;
    findPendingPaginated: jest.Mock<(...args: unknown[]) => Promise<unknown>>;
    findDuplicateStudentCard: jest.Mock<(...args: unknown[]) => Promise<unknown>>;
    findActiveHssvVoucherCode: jest.Mock<(...args: unknown[]) => Promise<unknown>>;
    create: jest.Mock<(...args: unknown[]) => Promise<unknown>>;
    updateById: jest.Mock<(...args: unknown[]) => Promise<unknown>>;
  };
  let mediaService: {
    ensureValidMedia: jest.Mock<(...args: unknown[]) => Promise<unknown>>;
    reencodeImageInPlace: jest.Mock<(...args: unknown[]) => Promise<unknown>>;
    deleteFileIfExists: jest.Mock<(...args: unknown[]) => Promise<unknown>>;
  };

  beforeEach(() => {
    repository = {
      findByUserId: jest.fn<(...args: unknown[]) => Promise<unknown>>(),
      findById: jest.fn<(...args: unknown[]) => Promise<unknown>>(),
      findPendingPaginated: jest.fn<(...args: unknown[]) => Promise<unknown>>(),
      findDuplicateStudentCard: jest.fn<(...args: unknown[]) => Promise<unknown>>().mockResolvedValue(null),
      findActiveHssvVoucherCode: jest.fn<(...args: unknown[]) => Promise<unknown>>().mockResolvedValue(null),
      create: jest.fn<(...args: unknown[]) => Promise<unknown>>(),
      updateById: jest.fn<(...args: unknown[]) => Promise<unknown>>(),
    };
    mediaService = {
      ensureValidMedia: jest.fn<(...args: unknown[]) => Promise<unknown>>(),
      reencodeImageInPlace: jest.fn<(...args: unknown[]) => Promise<unknown>>(),
      deleteFileIfExists: jest.fn<(...args: unknown[]) => Promise<unknown>>(),
    };

    service = new StudentProfileService(
      repository as unknown as StudentProfileRepository,
      mediaService as unknown as MediaService,
    );
  });

  it('uploadCard ném BadRequestException khi thiếu file', async () => {
    await expect(
      service.uploadCard(new Types.ObjectId().toString(), undefined as unknown as Express.Multer.File),
    ).rejects.toThrow(BadRequestException);
  });

  it('uploadCard tạo mới profile với PENDING_ID khi chưa có hồ sơ', async () => {
    const userId = new Types.ObjectId().toString();
    repository.findByUserId.mockResolvedValue(null);
    repository.create.mockResolvedValue({ _id: 'sp1', studentIdCard: 'PENDING_ID' });

    const file = {
      path: '/tmp/hssv-1.jpg',
      filename: 'hssv-1.jpg',
    } as Express.Multer.File;

    const result = await service.uploadCard(userId, file);
    expect(mediaService.ensureValidMedia).toHaveBeenCalledWith('/tmp/hssv-1.jpg', ['image']);
    expect(repository.create).toHaveBeenCalledWith(
      expect.objectContaining({
        studentCardImage: '/uploads/verify/hssv-1.jpg',
        studentIdCard: 'PENDING_ID',
        schoolName: 'PENDING_SCHOOL',
      }),
    );
    expect(result).toEqual({ _id: 'sp1', studentIdCard: 'PENDING_ID' });
  });

  it('verifyProfile ném NotFoundException nếu không tìm thấy hồ sơ', async () => {
    repository.findById.mockResolvedValue(null);
    await expect(
      service.verifyProfile(new Types.ObjectId().toString(), {
        status: HssvVerificationStatus.VERIFIED,
      }),
    ).rejects.toThrow(NotFoundException);
  });

  it('verifyProfile duyệt thành công trả về voucherCode thật từ DB hoặc null', async () => {
    const id = new Types.ObjectId().toString();
    repository.findById.mockResolvedValue({
      _id: id,
      studentIdCard: 'SV001',
      schoolName: 'ĐH Bách Khoa',
    });
    repository.updateById.mockResolvedValue({ _id: id });
    repository.findActiveHssvVoucherCode.mockResolvedValue('HSSV2026');

    const res = await service.verifyProfile(id, {
      status: HssvVerificationStatus.VERIFIED,
    });
    expect(repository.updateById).toHaveBeenCalledWith(
      id,
      expect.objectContaining({
        isHSSVVerified: HssvVerificationStatus.VERIFIED,
        $unset: { rejectedReason: 1 },
      }),
    );
    expect(res).toEqual(
      expect.objectContaining({
        success: true,
        voucherCode: 'HSSV2026',
      }),
    );
  });

  it('verifyProfile từ chối duyệt khi thiếu MSSV/tên trường thực tế hoặc bị trùng', async () => {
    const id = new Types.ObjectId().toString();
    repository.findById.mockResolvedValue({
      _id: id,
      studentIdCard: 'PENDING_ID',
      schoolName: 'PENDING_SCHOOL',
    });

    await expect(
      service.verifyProfile(id, { status: HssvVerificationStatus.VERIFIED }),
    ).rejects.toThrow(BadRequestException);

    repository.findDuplicateStudentCard.mockResolvedValue({ _id: new Types.ObjectId() });
    await expect(
      service.verifyProfile(id, {
        status: HssvVerificationStatus.VERIFIED,
        studentIdCard: 'SV001',
        schoolName: 'ĐH Bách Khoa',
      }),
    ).rejects.toThrow(ConflictException);
  });

  it('updateProfile dùng $unset rejectedReason và chặn sửa khi đã VERIFIED', async () => {
    const userId = new Types.ObjectId().toString();
    const profileId = new Types.ObjectId();
    repository.findByUserId.mockResolvedValue({
      _id: profileId,
      isHSSVVerified: HssvVerificationStatus.REJECTED,
    });
    repository.updateById.mockResolvedValue({ _id: profileId });

    await service.updateProfile(userId, {
      studentIdCard: '20123456',
      schoolName: 'ĐH KHTN',
    });
    expect(repository.updateById).toHaveBeenCalledWith(
      String(profileId),
      expect.objectContaining({
        $unset: { rejectedReason: 1 },
      }),
    );

    repository.findByUserId.mockResolvedValue({
      _id: profileId,
      isHSSVVerified: HssvVerificationStatus.VERIFIED,
    });
    await expect(
      service.updateProfile(userId, {
        studentIdCard: '20123456',
        schoolName: 'ĐH KHTN',
      }),
    ).rejects.toThrow(BadRequestException);
  });

  it('UpdateStudentProfileDto từ chối studentCardImage ngoài /uploads/verify/', async () => {
    const pipe = new ValidationPipe({ whitelist: true, transform: true });
    await expect(
      pipe.transform(
        {
          studentIdCard: 'SV123',
          schoolName: 'ĐH CNTT',
          studentCardImage: 'https://evil.example/xss.png',
        },
        { type: 'body', metatype: UpdateStudentProfileDto },
      ),
    ).rejects.toThrow(BadRequestException);
  });
});
