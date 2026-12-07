import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { ClientSession, Model, Types } from 'mongoose';
import { BaseRepository, PaginatedResult } from '../../../../common/repositories/base.repository';
import { getVnYear } from '../../../../common/utils/vn-date.helper';
import { StockReceipt } from '../schemas/stock-receipt.schema';

@Injectable()
export class StockReceiptRepository extends BaseRepository<StockReceipt> {
  constructor(
    @InjectModel(StockReceipt.name)
    private readonly stockReceiptModel: Model<StockReceipt>,
  ) {
    super(stockReceiptModel);
  }

  async generateReceiptNumber(session?: ClientSession): Promise<string> {
    const year = getVnYear();
    const query = this.stockReceiptModel.findOne().sort({ createdAt: -1 }).select('receiptNumber');
    if (session) {
      query.session(session);
    }
    const lastReceipt = await query.lean().exec();

    let nextNumber = 1;
    if (lastReceipt?.receiptNumber) {
      const parsed = Number.parseInt(lastReceipt.receiptNumber.split('-')[2] ?? '', 10);
      if (!Number.isNaN(parsed)) {
        nextNumber = parsed + 1;
      }
    }

    return `SR-${year}-${String(nextNumber).padStart(3, '0')}`;
  }

  async findByIdPopulated(id: string | Types.ObjectId): Promise<StockReceipt | null> {
    return (await this.stockReceiptModel
      .findById(id)
      .populate('product')
      .populate('branch')
      .populate('createdBy', 'name email')
      .lean()
      .exec()) as StockReceipt | null;
  }

  async paginateReceipts(
    filter: Record<string, unknown>,
    page: number,
    limit: number,
  ): Promise<PaginatedResult<StockReceipt>> {
    return this.paginate({
      filter,
      page,
      limit,
      sort: { receiptDate: -1 },
      populate: [
        { path: 'product', select: 'name' },
        { path: 'branch', select: 'name' },
        { path: 'createdBy', select: 'name email' },
      ],
    });
  }
}
