import { Injectable } from '@nestjs/common';
import { ClientSession } from 'mongoose';
import { getVnNow } from '../../../common/utils/vn-date.helper';
import { StudentProfileRepository } from '../../auth-user/student-profile/repositories/student-profile.repository';
import { HssvVerificationStatus } from '../../auth-user/student-profile/schemas/student-profile.schema';
import { VoucherRepository } from './repositories/voucher.repository';
import { Voucher, VoucherDiscountType } from './schemas/voucher.schema';

export interface VoucherDiscountResult {
  discount: number;
  reason: string | null;
  voucher?: Voucher;
}

@Injectable()
export class VoucherCalculatorService {
  constructor(
    private readonly voucherRepository: VoucherRepository,
    private readonly studentProfileRepository: StudentProfileRepository,
  ) {}

  async calculateDiscount(
    voucherCode: string | undefined | null,
    currentSubTotal: number,
    userId: string,
    session?: ClientSession,
  ): Promise<VoucherDiscountResult> {
    if (!voucherCode || !voucherCode.trim()) {
      return { discount: 0, reason: null };
    }

    const now = getVnNow();
    const voucher = await this.voucherRepository.findValidForCalculation(voucherCode, now);

    if (!voucher || voucher.usedCount >= voucher.usageLimit) {
      return { discount: 0, reason: 'Mã đã hết hạn hoặc hết lượt' };
    }

    const userUsageCount = await this.voucherRepository.countUserVoucherUsage(
      userId,
      voucher.code,
      session,
    );
    if (userUsageCount >= voucher.maxUsagePerUser) {
      return {
        discount: 0,
        reason: `Bạn đã sử dụng mã này ${voucher.maxUsagePerUser} lần`,
      };
    }

    if (voucher.isHSSVOnly) {
      const student = await this.studentProfileRepository.findOne({
        userId,
        isHSSVVerified: HssvVerificationStatus.VERIFIED,
      });
      if (!student) {
        return { discount: 0, reason: 'Chỉ dành cho thành viên ưu đãi đã xác thực' };
      }
    }

    let discount = 0;
    if (voucher.discountType === VoucherDiscountType.HSSV_TIERED) {
      // Tạo bản sao trước khi sort để tránh mutate mảng gốc trên document
      const sortedTiers = [...(voucher.hssvTiers ?? [])].sort(
        (a, b) => b.minOrderValue - a.minOrderValue,
      );
      const matchingTier = sortedTiers.find((tier) => currentSubTotal >= tier.minOrderValue);
      if (!matchingTier) {
        return { discount: 0, reason: 'Chưa đạt giá trị đơn tối thiểu' };
      }
      discount = matchingTier.discountAmount;
    } else {
      if (currentSubTotal < voucher.minOrderAmount) {
        return { discount: 0, reason: 'Chưa đủ điều kiện đơn tối thiểu' };
      }

      if (voucher.discountType === VoucherDiscountType.PERCENTAGE) {
        discount = Math.round((currentSubTotal * (voucher.discountValue ?? 0)) / 100);
        if (voucher.maxDiscount !== undefined && voucher.maxDiscount > 0) {
          discount = Math.min(discount, voucher.maxDiscount);
        }
      } else {
        discount = voucher.discountValue ?? 0;
      }
    }

    return {
      discount: Math.max(0, Math.min(Math.round(discount), currentSubTotal)),
      reason: null,
      voucher,
    };
  }
}
