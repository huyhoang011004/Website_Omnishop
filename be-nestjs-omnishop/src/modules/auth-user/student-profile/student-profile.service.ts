import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Types } from 'mongoose';
import { MediaService } from '../../../common/utils/media.service';
import {
  PendingStudentQueryDto,
  UpdateStudentProfileDto,
  VerifyStudentProfileDto,
} from './dto/student-profile.dto';
import { StudentProfileRepository } from './repositories/student-profile.repository';
import { HssvVerificationStatus, StudentProfile } from './schemas/student-profile.schema';

@Injectable()
export class StudentProfileService {
  constructor(
    private readonly studentProfileRepository: StudentProfileRepository,
    private readonly mediaService: MediaService,
  ) {}

  async uploadCard(userId: string, file: Express.Multer.File): Promise<StudentProfile> {
    if (!file) {
      throw new BadRequestException('Vui lòng tải lên ảnh thẻ học sinh/sinh viên');
    }
    await this.mediaService.ensureValidMedia(file.path, ['image']);

    const existing = await this.studentProfileRepository.findByUserId(userId);
    if (
      existing &&
      (existing.isHSSVVerified === HssvVerificationStatus.VERIFIED ||
        existing.isHSSVVerified === HssvVerificationStatus.PENDING)
    ) {
      await this.mediaService.deleteFileIfExists(file.path);
      throw new BadRequestException(
        existing.isHSSVVerified === HssvVerificationStatus.VERIFIED
          ? 'Tài khoản HSSV đã được xác thực'
          : 'Hồ sơ HSSV đang chờ duyệt, vui lòng không gửi lại',
      );
    }

    await this.mediaService.reencodeImageInPlace(file.path, { maxWidth: 1080, maxSizeMB: 2 });
    const imageUrl = `/uploads/verify/${file.filename}`;

    if (existing) {
      if (existing.studentCardImage && existing.studentCardImage.startsWith('/uploads/')) {
        await this.mediaService.deleteFileIfExists(existing.studentCardImage);
      }
      const updated = await this.studentProfileRepository.updateById(String(existing._id), {
        studentCardImage: imageUrl,
        isHSSVVerified: HssvVerificationStatus.PENDING,
        $unset: { rejectedReason: 1 },
      });
      if (!updated) {
        throw new NotFoundException('Không tìm thấy hồ sơ HSSV');
      }
      return updated;
    }

    return this.studentProfileRepository.create({
      userId: new Types.ObjectId(userId),
      studentCardImage: imageUrl,
      studentIdCard: 'PENDING_ID',
      schoolName: 'PENDING_SCHOOL',
      isHSSVVerified: HssvVerificationStatus.PENDING,
    });
  }

  async updateProfile(userId: string, dto: UpdateStudentProfileDto): Promise<StudentProfile> {
    const studentIdCard = dto.studentIdCard.trim();
    const schoolName = dto.schoolName.trim();
    if (studentIdCard === 'PENDING_ID' || schoolName === 'PENDING_SCHOOL') {
      throw new BadRequestException('Vui lòng nhập MSSV và tên trường hợp lệ');
    }

    const existing = await this.studentProfileRepository.findByUserId(userId);

    if (existing) {
      if (existing.isHSSVVerified === HssvVerificationStatus.VERIFIED) {
        throw new BadRequestException('Tài khoản HSSV đã được xác thực, không thể chỉnh sửa');
      }

      const updated = await this.studentProfileRepository.updateById(String(existing._id), {
        studentIdCard,
        schoolName,
        ...(dto.studentCardImage ? { studentCardImage: dto.studentCardImage } : {}),
        isHSSVVerified: HssvVerificationStatus.PENDING,
        $unset: { rejectedReason: 1 },
      });
      if (!updated) {
        throw new NotFoundException('Không tìm thấy hồ sơ HSSV');
      }
      return updated;
    }

    if (!dto.studentCardImage) {
      throw new BadRequestException('Vui lòng tải lên ảnh thẻ học sinh/sinh viên trước');
    }

    return this.studentProfileRepository.create({
      userId: new Types.ObjectId(userId),
      studentIdCard,
      schoolName,
      studentCardImage: dto.studentCardImage,
      isHSSVVerified: HssvVerificationStatus.PENDING,
    });
  }

  async getMyProfile(userId: string): Promise<StudentProfile | null> {
    return this.studentProfileRepository.findByUserId(userId, { populateUser: true });
  }

  async getPendingProfiles(query: PendingStudentQueryDto) {
    return this.studentProfileRepository.findPendingPaginated(query.page ?? 1, query.limit ?? 10);
  }

  async verifyProfile(id: string, dto: VerifyStudentProfileDto) {
    const profile = await this.studentProfileRepository.findById(id);
    if (!profile) {
      throw new NotFoundException('Không tìm thấy hồ sơ HSSV');
    }

    if (dto.status === HssvVerificationStatus.REJECTED) {
      await this.studentProfileRepository.updateById(id, {
        isHSSVVerified: HssvVerificationStatus.REJECTED,
        rejectedReason: dto.rejectedReason?.trim() || 'Thông tin thẻ không hợp lệ',
      });
      return {
        success: true,
        message: 'Đã từ chối hồ sơ xác thực HSSV',
      };
    }

    const finalStudentIdCard = (dto.studentIdCard ?? profile.studentIdCard)?.trim();
    const finalSchoolName = (dto.schoolName ?? profile.schoolName)?.trim();

    if (
      !finalStudentIdCard ||
      !finalSchoolName ||
      finalStudentIdCard === 'PENDING_ID' ||
      finalSchoolName === 'PENDING_SCHOOL'
    ) {
      throw new BadRequestException('Cần bổ sung Tên trường và MSSV hợp lệ khi phê duyệt');
    }

    const duplicate = await this.studentProfileRepository.findDuplicateStudentCard(
      finalStudentIdCard,
      finalSchoolName,
      id,
    );
    if (duplicate) {
      throw new ConflictException('Mã số sinh viên tại trường này đã tồn tại trên hệ thống');
    }

    await this.studentProfileRepository.updateById(id, {
      isHSSVVerified: HssvVerificationStatus.VERIFIED,
      studentIdCard: finalStudentIdCard,
      schoolName: finalSchoolName,
      $unset: { rejectedReason: 1 },
    });

    const voucherCode = await this.studentProfileRepository.findActiveHssvVoucherCode();
    const instruction = voucherCode
      ? `Xác thực thành công! Hãy nhập mã voucher độc quyền: [ ${voucherCode} ] tại giỏ hàng để được giảm giá ưu đãi HSSV!`
      : 'Tài khoản của bạn đã mở khóa đặc quyền HSSV.';

    return {
      success: true,
      message: 'Xác thực hồ sơ HSSV thành công',
      voucherCode,
      instruction,
    };
  }
}
