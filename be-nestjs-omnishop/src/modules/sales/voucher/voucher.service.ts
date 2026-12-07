import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { getVnNow } from '../../../common/utils/vn-date.helper';
import { StudentProfileRepository } from '../../auth-user/student-profile/repositories/student-profile.repository';
import { HssvVerificationStatus } from '../../auth-user/student-profile/schemas/student-profile.schema';
import { CreateVoucherDto, UpdateVoucherDto } from './dto/voucher.dto';
import { VoucherRepository } from './repositories/voucher.repository';
import { Voucher, VoucherDiscountType } from './schemas/voucher.schema';

export interface VoucherWithUsage extends Voucher {
  userUsageCount: number;
  remainingUserUsage: number;
}

@Injectable()
export class VoucherService {
  constructor(
    private readonly voucherRepository: VoucherRepository,
    private readonly studentProfileRepository: StudentProfileRepository,
  ) {}

  async getAllVouchers(userId?: string, isHSSVOnlyQuery?: string): Promise<VoucherWithUsage[]> {
    const now = getVnNow();
    const isHSSVOnly = isHSSVOnlyQuery === 'true';

    let isHSSVVerified = false;
    if (!isHSSVOnly && userId) {
      const student = await this.studentProfileRepository.findOne({
        userId,
        isHSSVVerified: HssvVerificationStatus.VERIFIED,
      });
      isHSSVVerified = Boolean(student);
    }

    const vouchers = await this.voucherRepository.findAvailableVouchers({
      isHSSVOnly,
      includeHSSV: isHSSVVerified,
      now,
    });

    return Promise.all(
      vouchers.map(async (voucher) => {
        const userUsageCount = userId
          ? await this.voucherRepository.countUserVoucherUsage(userId, voucher.code)
          : 0;
        return {
          ...voucher,
          userUsageCount,
          remainingUserUsage: Math.max(0, voucher.maxUsagePerUser - userUsageCount),
        };
      }),
    );
  }

  async getVoucherByCode(code: string): Promise<Voucher> {
    const voucher = await this.voucherRepository.findActiveByCode(code, getVnNow());
    if (!voucher) {
      throw new NotFoundException('Voucher không tồn tại hoặc đã hết hạn');
    }
    return voucher;
  }

  async getAllVouchersAdmin(): Promise<Voucher[]> {
    return this.voucherRepository.findMany({}, { sort: { createdAt: -1 } });
  }

  async createVoucher(dto: CreateVoucherDto): Promise<Voucher> {
    const normalizedCode = dto.code.trim().toUpperCase();
    const existing = await this.voucherRepository.findByCode(normalizedCode);
    if (existing) {
      throw new BadRequestException('Mã voucher đã tồn tại');
    }

    const start = new Date(dto.startDate);
    const expiry = new Date(dto.expiryDate);
    if (expiry <= start) {
      throw new BadRequestException('Ngày hết hạn phải sau ngày bắt đầu sử dụng mã');
    }

    if (
      dto.discountType === VoucherDiscountType.HSSV_TIERED &&
      (!dto.hssvTiers || dto.hssvTiers.length === 0)
    ) {
      throw new BadRequestException('Voucher ưu đãi phân tầng phải có ít nhất 1 mức giảm');
    }

    return this.voucherRepository.create({
      ...dto,
      code: normalizedCode,
      startDate: start,
      expiryDate: expiry,
    });
  }

  async updateVoucher(id: string, dto: UpdateVoucherDto): Promise<Voucher> {
    const existing = await this.voucherRepository.findById(id);
    if (!existing) {
      throw new NotFoundException('Không tìm thấy voucher');
    }

    const nextStart = dto.startDate ? new Date(dto.startDate) : existing.startDate;
    const nextExpiry = dto.expiryDate ? new Date(dto.expiryDate) : existing.expiryDate;
    if (nextExpiry <= nextStart) {
      throw new BadRequestException('Ngày hết hạn phải sau ngày bắt đầu sử dụng mã');
    }

    const updatePayload: Record<string, unknown> = { ...dto };
    if (dto.code) {
      const normalizedCode = dto.code.trim().toUpperCase();
      if (normalizedCode !== existing.code) {
        const duplicate = await this.voucherRepository.findByCode(normalizedCode);
        if (duplicate) {
          throw new BadRequestException('Mã voucher đã tồn tại');
        }
      }
      updatePayload.code = normalizedCode;
    }
    if (dto.startDate) updatePayload.startDate = nextStart;
    if (dto.expiryDate) updatePayload.expiryDate = nextExpiry;

    const updated = await this.voucherRepository.updateById(id, { $set: updatePayload });
    if (!updated) {
      throw new NotFoundException('Không tìm thấy voucher');
    }
    return updated;
  }

  async deleteVoucher(id: string): Promise<{ message: string }> {
    const deleted = await this.voucherRepository.deleteById(id);
    if (!deleted) {
      throw new NotFoundException('Không tìm thấy voucher');
    }
    return { message: 'Đã xóa voucher' };
  }
}
