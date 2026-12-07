import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { ClientSession, Model, Types } from 'mongoose';
import { BaseRepository } from '../../../../common/repositories/base.repository';
import { getVnNow } from '../../../../common/utils/vn-date.helper';
import { VoucherUsage } from '../schemas/voucher-usage.schema';
import { Voucher } from '../schemas/voucher.schema';

function isMongoErrorCode(error: unknown, code: number): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    (error as { code: unknown }).code === code
  );
}

function isWriteConflictError(error: unknown): boolean {
  if (isMongoErrorCode(error, 112)) {
    return true;
  }
  return (
    typeof error === 'object' &&
    error !== null &&
    'errorLabels' in error &&
    Array.isArray((error as { errorLabels?: unknown }).errorLabels) &&
    (error as { errorLabels: unknown[] }).errorLabels.includes('TransientTransactionError')
  );
}

@Injectable()
export class VoucherRepository extends BaseRepository<Voucher> {
  constructor(
    @InjectModel(Voucher.name)
    private readonly voucherModel: Model<Voucher>,
    @InjectModel(VoucherUsage.name)
    private readonly voucherUsageModel: Model<VoucherUsage>,
  ) {
    super(voucherModel);
  }

  async findByCode(code: string): Promise<Voucher | null> {
    return this.findOne({ code: code.trim().toUpperCase() });
  }

  async findActiveByCode(code: string, now: Date): Promise<Voucher | null> {
    return this.findOne({
      code: code.trim().toUpperCase(),
      isActive: true,
      expiryDate: { $gte: now },
    });
  }

  async findValidForCalculation(code: string, now: Date): Promise<Voucher | null> {
    return this.findOne({
      code: code.trim().toUpperCase(),
      isActive: true,
      startDate: { $lte: now },
      expiryDate: { $gte: now },
    });
  }

  async findAvailableVouchers(params: {
    isHSSVOnly?: boolean;
    includeHSSV: boolean;
    now: Date;
  }): Promise<Voucher[]> {
    const query: Record<string, unknown> = {
      isActive: true,
      expiryDate: { $gte: params.now },
      $expr: { $lt: ['$usedCount', '$usageLimit'] },
    };

    if (params.isHSSVOnly) {
      query.isHSSVOnly = true;
    } else if (!params.includeHSSV) {
      query.isHSSVOnly = { $ne: true };
    }

    return (await this.voucherModel.find(query).sort({ startDate: 1 }).lean().exec()) as Voucher[];
  }

  async countUserVoucherUsage(
    userId: string,
    code: string,
    session?: ClientSession,
  ): Promise<number> {
    if (!Types.ObjectId.isValid(userId)) {
      return 0;
    }
    const ordersCollection = this.voucherModel.db.collection('orders');
    return ordersCollection.countDocuments(
      {
        user: new Types.ObjectId(userId),
        appliedVoucher: code.toUpperCase(),
        orderStatus: { $nin: ['Đã hủy'] },
      },
      session ? { session } : undefined,
    );
  }

  async incrementUsedCountIfAvailable(
    code: string,
    session?: ClientSession,
  ): Promise<Voucher | null> {
    const now = getVnNow();
    return (await this.voucherModel
      .findOneAndUpdate(
        {
          code: code.trim().toUpperCase(),
          isActive: true,
          startDate: { $lte: now },
          expiryDate: { $gte: now },
          $expr: { $lt: ['$usedCount', '$usageLimit'] },
        },
        { $inc: { usedCount: 1 } },
        { new: true, ...(session ? { session } : {}) },
      )
      .lean()
      .exec()) as Voucher | null;
  }

  async incrementUserUsageIfAvailable(
    code: string,
    userId: string,
    maxUsagePerUser: number,
    session?: ClientSession,
  ): Promise<boolean> {
    if (!Types.ObjectId.isValid(userId) || maxUsagePerUser < 1) {
      return false;
    }
    const normalizedCode = code.trim().toUpperCase();
    const userObjId = new Types.ObjectId(userId);
    const existing = await this.voucherUsageModel
      .findOne({ code: normalizedCode, userId: userObjId })
      .lean()
      .exec();

    if (!existing) {
      // Seed ngoài session để tránh làm abort transaction nếu 2 request song song đụng unique index
      const seedCount = await this.countUserVoucherUsage(userId, normalizedCode);
      if (seedCount >= maxUsagePerUser) {
        return false;
      }
      try {
        await this.voucherUsageModel.updateOne(
          { code: normalizedCode, userId: userObjId },
          { $setOnInsert: { code: normalizedCode, userId: userObjId, count: seedCount } },
          { upsert: true },
        );
      } catch (error) {
        if (!isMongoErrorCode(error, 11000)) {
          throw error;
        }
      }
    }

    try {
      const updated = await this.voucherUsageModel
        .findOneAndUpdate(
          { code: normalizedCode, userId: userObjId, count: { $lt: maxUsagePerUser } },
          { $inc: { count: 1 } },
          { new: true, ...(session ? { session } : {}) },
        )
        .lean()
        .exec();
      return Boolean(updated);
    } catch (error) {
      if (isWriteConflictError(error) || isMongoErrorCode(error, 11000)) {
        return false;
      }
      throw error;
    }
  }

  async decrementUsedCount(code: string, session?: ClientSession): Promise<Voucher | null> {
    return (await this.voucherModel
      .findOneAndUpdate(
        {
          code: code.trim().toUpperCase(),
          usedCount: { $gt: 0 },
        },
        { $inc: { usedCount: -1 } },
        { new: true, ...(session ? { session } : {}) },
      )
      .lean()
      .exec()) as Voucher | null;
  }

  async decrementUserUsage(
    code: string,
    userId: string,
    session?: ClientSession,
  ): Promise<void> {
    if (!Types.ObjectId.isValid(userId)) {
      return;
    }
    await this.voucherUsageModel
      .findOneAndUpdate(
        { code: code.trim().toUpperCase(), userId: new Types.ObjectId(userId), count: { $gt: 0 } },
        { $inc: { count: -1 } },
        session ? { session } : {},
      )
      .lean()
      .exec();
  }
}
