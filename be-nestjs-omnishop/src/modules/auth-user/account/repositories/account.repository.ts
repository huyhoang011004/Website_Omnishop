import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { BaseRepository, PaginatedResult } from '../../../../common/repositories/base.repository';
import { escapeRegex } from '../../../../common/utils/regex.util';
import { Account } from '../schemas/account.schema';

export interface AdminUsersQueryParams {
  status?: 'all' | 'active' | 'deleted';
  page?: number;
  limit?: number;
  search?: string;
}

@Injectable()
export class AccountRepository extends BaseRepository<Account> {
  constructor(@InjectModel(Account.name) accountModel: Model<Account>) {
    super(accountModel);
  }

  async findByEmailWithSecrets(email: string): Promise<Account | null> {
    return this.findOne(
      { email: email.trim().toLowerCase() },
      { select: '+password +otpCode' },
    );
  }

  async findByIdWithPassword(id: string): Promise<Account | null> {
    return this.findById(id, { select: '+password' });
  }

  async findByEmail(email: string): Promise<Account | null> {
    return this.findOne({ email: email.trim().toLowerCase() });
  }

  async findByPhone(phone: string): Promise<Account | null> {
    return this.findOne({ phone: phone.trim() });
  }

  async findAllForAdmin(params: AdminUsersQueryParams): Promise<PaginatedResult<Account>> {
    const filter: Record<string, unknown> = {};

    if (params.status === 'active') {
      filter.isDeleted = false;
    } else if (params.status === 'deleted') {
      filter.isDeleted = true;
    }

    if (params.search?.trim()) {
      const safeRegex = new RegExp(escapeRegex(params.search.trim()), 'i');
      filter.$or = [{ name: safeRegex }, { email: safeRegex }, { phone: safeRegex }];
    }

    return this.paginate({
      filter,
      page: params.page ?? 1,
      limit: params.limit ?? 10,
      sort: { createdAt: -1 },
      select: '-password -otpCode',
    });
  }
}
