import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { Types } from 'mongoose';
import { MAX_PAGINATION_LIMIT } from '../../../common/repositories/base.repository';
import { RevalidateService } from '../../../common/services/revalidate.service';
import { getVnDayRange, getVnHour, getVnNow } from '../../../common/utils/vn-date.helper';
import { CreateFlashSaleDto, FlashSaleProductDto, QueryFlashSaleDto, UpdateFlashSaleDto } from './dto/flash-sale.dto';
import { FlashSaleRepository } from './repositories/flash-sale.repository';
import { FlashSale, FlashSaleProductItem } from './schemas/flash-sale.schema';

@Injectable()
export class FlashSaleService {
  constructor(
    private readonly flashSaleRepository: FlashSaleRepository,
    private readonly revalidateService: RevalidateService,
  ) {}

  private ensureNoDuplicateProducts(products?: FlashSaleProductDto[]): void {
    if (!products || products.length === 0) {
      return;
    }
    const ids = products.map((p) => p.product);
    if (new Set(ids).size !== ids.length) {
      throw new BadRequestException('Danh sách sản phẩm không được trùng lặp.');
    }
  }

  private mapProducts(products?: FlashSaleProductDto[]): FlashSaleProductItem[] {
    return (products ?? []).map((p) => ({
      product: new Types.ObjectId(p.product),
      flashSalePrice: p.flashSalePrice,
      flashSaleStock: p.flashSaleStock,
      soldCount: p.soldCount ?? 0,
      userLimit: p.userLimit ?? 1,
    }));
  }

  async getCurrentFlashSale(baseDate?: Date) {
    const now = getVnNow(baseDate);
    const currentHour = getVnHour(now);
    const activeSale = await this.flashSaleRepository.findActiveSale(now);

    if (!activeSale) {
      return {
        success: true,
        message: 'Không có chương trình Flash Sale nào hôm nay',
        data: null,
      };
    }

    const activeProducts = (activeSale.products ?? []).filter((p) => p.product !== null);
    const durationHours = activeSale.duration / 60;
    const activeSlot = activeSale.timeSlots.find(
      (slot) => currentHour >= slot && currentHour < slot + durationHours,
    );

    if (activeSlot === undefined) {
      const sortedSlots = [...activeSale.timeSlots].sort((a, b) => a - b);
      const nextSlots = sortedSlots.filter((slot) => slot > currentHour);
      const nextSlot = nextSlots.length > 0 ? nextSlots[0] : sortedSlots[0];

      return {
        success: true,
        message: 'Chưa đến khung giờ Flash Sale tiếp theo',
        data: {
          name: activeSale.name,
          nextSlot,
          timeSlots: activeSale.timeSlots,
          duration: activeSale.duration,
          isNextDay: nextSlots.length === 0,
          products: [],
        },
      };
    }

    const { start: vnDayStart } = getVnDayRange(now);
    const startTime = new Date(vnDayStart.getTime() + activeSlot * 60 * 60 * 1000);
    const endTime = new Date(startTime.getTime() + activeSale.duration * 60 * 1000);

    return {
      success: true,
      message: 'Lấy dữ liệu Flash Sale thành công',
      data: {
        _id: activeSale._id,
        name: activeSale.name,
        slot: activeSlot,
        startTime: startTime.toISOString(),
        endTime: endTime.toISOString(),
        duration: activeSale.duration,
        products: activeProducts,
      },
    };
  }

  async getAllFlashSales(query: QueryFlashSaleDto) {
    const page = Math.max(1, query.page ?? 1);
    const limit = Math.min(MAX_PAGINATION_LIMIT, Math.max(1, query.limit ?? 10));
    const { items, total } = await this.flashSaleRepository.findPaginatedForAdmin(page, limit);
    return {
      success: true,
      data: items,
      totalPages: Math.ceil(total / limit) || 1,
      currentPage: page,
      totalCount: total,
    };
  }

  async getFlashSaleById(id: string): Promise<FlashSale> {
    const flashSale = await this.flashSaleRepository.findByIdPopulated(id);
    if (!flashSale) {
      throw new NotFoundException('Không tìm thấy đợt Flash Sale.');
    }
    return flashSale;
  }

  async createFlashSale(dto: CreateFlashSaleDto): Promise<FlashSale> {
    this.ensureNoDuplicateProducts(dto.products);
    const created = await this.flashSaleRepository.create({
      name: dto.name,
      startDate: new Date(dto.startDate),
      endDate: new Date(dto.endDate),
      timeSlots: dto.timeSlots,
      duration: dto.duration ?? 60,
      products: this.mapProducts(dto.products),
      isActive: dto.isActive ?? true,
    });
    void this.revalidateService.revalidate({ tags: ['flash-sales'], paths: ['/'] });
    return created;
  }

  async updateFlashSale(id: string, dto: UpdateFlashSaleDto): Promise<FlashSale> {
    const existing = await this.flashSaleRepository.findById(id);
    if (!existing) {
      throw new NotFoundException('Không tìm thấy đợt Flash Sale.');
    }
    this.ensureNoDuplicateProducts(dto.products);

    const updatePayload: Partial<FlashSale> = {
      ...(dto.name !== undefined ? { name: dto.name } : {}),
      ...(dto.startDate !== undefined ? { startDate: new Date(dto.startDate) } : {}),
      ...(dto.endDate !== undefined ? { endDate: new Date(dto.endDate) } : {}),
      ...(dto.timeSlots !== undefined ? { timeSlots: dto.timeSlots } : {}),
      ...(dto.duration !== undefined ? { duration: dto.duration } : {}),
      ...(dto.products !== undefined ? { products: this.mapProducts(dto.products) } : {}),
      ...(dto.isActive !== undefined ? { isActive: dto.isActive } : {}),
    };

    const updated = await this.flashSaleRepository.updateById(id, { $set: updatePayload });
    if (!updated) {
      throw new NotFoundException('Không tìm thấy đợt Flash Sale.');
    }
    void this.revalidateService.revalidate({ tags: ['flash-sales'], paths: ['/'] });
    return updated;
  }

  async deleteFlashSale(id: string): Promise<{ message: string }> {
    const deleted = await this.flashSaleRepository.deleteById(id);
    if (!deleted) {
      throw new NotFoundException('Không tìm thấy đợt Flash Sale để xóa.');
    }
    void this.revalidateService.revalidate({ tags: ['flash-sales'], paths: ['/'] });
    return { message: 'Đã xóa đợt Flash Sale thành công.' };
  }

  async toggleFlashSaleStatus(id: string) {
    const existing = await this.flashSaleRepository.findById(id, { select: 'isActive' });
    if (!existing) {
      throw new NotFoundException('Không tìm thấy đợt Flash Sale.');
    }
    const updated = await this.flashSaleRepository.updateById(id, {
      $set: { isActive: !existing.isActive },
    });
    if (!updated) {
      throw new NotFoundException('Không tìm thấy đợt Flash Sale.');
    }
    void this.revalidateService.revalidate({ tags: ['flash-sales'], paths: ['/'] });
    return {
      success: true,
      message: `Đã ${updated.isActive ? 'kích hoạt' : 'hủy kích hoạt'} đợt Flash Sale thành công.`,
      data: updated,
    };
  }
}
