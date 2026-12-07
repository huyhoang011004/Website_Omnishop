import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { BaseRepository, PaginatedResult } from '../../../../common/repositories/base.repository';
import { HssvVerificationStatus, StudentProfile } from '../schemas/student-profile.schema';

@Injectable()
export class StudentProfileRepository extends BaseRepository<StudentProfile> {
  constructor(
    @InjectModel(StudentProfile.name)
    studentProfileModel: Model<StudentProfile>,
  ) {
    super(studentProfileModel);
  }

  async findByUserId(
    userId: string | Types.ObjectId,
    options?: { populateUser?: boolean },
  ): Promise<StudentProfile | null> {
    const objectId = typeof userId === 'string' ? new Types.ObjectId(userId) : userId;
    return this.findOne(
      { userId: objectId },
      options?.populateUser
        ? { populate: { path: 'userId', select: 'name email phone' } }
        : undefined,
    );
  }

  async findPendingPaginated(page = 1, limit = 10): Promise<PaginatedResult<StudentProfile>> {
    return this.paginate({
      filter: { isHSSVVerified: HssvVerificationStatus.PENDING },
      page,
      limit,
      sort: { createdAt: -1 },
      populate: { path: 'userId', select: 'name email phone' },
    });
  }

  async resetHssvStatusByUserId(userId: string | Types.ObjectId): Promise<void> {
    const objectId = typeof userId === 'string' ? new Types.ObjectId(userId) : userId;
    await this.updateOne(
      { userId: objectId },
      { isHSSVVerified: HssvVerificationStatus.UNVERIFIED },
    );
  }

  async findDuplicateStudentCard(
    studentIdCard: string,
    schoolName: string,
    excludeId: string | Types.ObjectId,
  ): Promise<StudentProfile | null> {
    const objectId = typeof excludeId === 'string' ? new Types.ObjectId(excludeId) : excludeId;
    return this.findOne({
      studentIdCard: studentIdCard.trim(),
      schoolName: schoolName.trim(),
      _id: { $ne: objectId },
    });
  }

  async findActiveHssvVoucherCode(): Promise<string | null> {
    const voucher = await this.model.db
      .collection<{ code?: unknown }>('vouchers')
      .findOne({ isHSSVOnly: true, isActive: true }, { projection: { code: 1 } });
    return typeof voucher?.code === 'string' ? voucher.code : null;
  }

  async deleteByUserId(userId: string | Types.ObjectId): Promise<void> {
    const objectId = typeof userId === 'string' ? new Types.ObjectId(userId) : userId;
    await this.deleteMany({ userId: objectId });
  }
}
