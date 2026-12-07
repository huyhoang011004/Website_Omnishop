import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { BaseRepository, PaginatedResult } from '../../../../common/repositories/base.repository';
import { Contact } from '../schemas/contact.schema';

@Injectable()
export class ContactRepository extends BaseRepository<Contact> {
  constructor(@InjectModel(Contact.name) contactModel: Model<Contact>) {
    super(contactModel);
  }

  async findPaginatedContacts(
    filter: Record<string, unknown>,
    page: number,
    limit: number,
  ): Promise<PaginatedResult<Contact>> {
    return this.paginate({
      filter,
      page,
      limit,
      sort: { createdAt: -1 },
      populate: { path: 'processedBy', select: 'name role' },
    });
  }
}
