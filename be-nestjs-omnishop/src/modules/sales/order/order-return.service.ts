import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { MediaService } from '../../../common/utils/media.service';
import { ReturnOrderDto } from './dto/order.dto';
import { assertCanReturnOrder } from './helpers/order-ghn.helper';
import { OrderRepository } from './repositories/order.repository';
import { Order, OrderStatus, ReturnStatus } from './schemas/order.schema';

const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

export interface UploadedOrderReturnFiles {
  returnImages?: Express.Multer.File[];
  returnVideo?: Express.Multer.File[];
}

function isSafeMediaUrl(value: string): boolean {
  const trimmed = value.trim();
  return (
    trimmed.startsWith('/uploads/') ||
    trimmed.startsWith('https://') ||
    trimmed.startsWith('http://')
  );
}

function parseMediaArray(raw: unknown): string[] {
  if (Array.isArray(raw)) {
    return raw
      .filter((item): item is string => typeof item === 'string' && isSafeMediaUrl(item))
      .map((item) => item.trim());
  }
  if (typeof raw === 'string' && raw.trim()) {
    try {
      const parsed = JSON.parse(raw) as unknown;
      return Array.isArray(parsed)
        ? parsed
            .filter((item): item is string => typeof item === 'string' && isSafeMediaUrl(item))
            .map((item) => item.trim())
        : [];
    } catch {
      return [];
    }
  }
  return [];
}

@Injectable()
export class OrderReturnService {
  constructor(
    private readonly orderRepository: OrderRepository,
    private readonly mediaService: MediaService,
  ) {}

  async confirmOrderReceived(orderId: string, userId: string): Promise<Order> {
    const order = await this.orderRepository.findById(orderId);
    if (!order) {
      throw new NotFoundException('Không tìm thấy đơn hàng');
    }
    if (String(order.user) !== userId) {
      throw new ForbiddenException('Bạn không có quyền xác nhận đơn hàng này');
    }
    if (order.orderStatus !== OrderStatus.DELIVERED) {
      throw new BadRequestException('Đơn hàng chưa ở trạng thái Đã giao');
    }

    const updated = await this.orderRepository.updateById(orderId, {
      $set: { isReceived: true, receivedAt: new Date() },
    });
    if (!updated) {
      throw new NotFoundException('Không tìm thấy đơn hàng');
    }
    return updated;
  }

  async requestOrderReturn(
    orderId: string,
    userId: string,
    dto: ReturnOrderDto,
    files?: UploadedOrderReturnFiles,
  ): Promise<Order> {
    const uploadedPaths = [
      ...(files?.returnImages ?? []).map((file) => file.path),
      ...(files?.returnVideo ?? []).map((file) => file.path),
    ];

    try {
      const order = await this.orderRepository.findById(orderId);
      if (!order) {
        throw new NotFoundException('Không tìm thấy đơn hàng');
      }
      assertCanReturnOrder(order, userId, SEVEN_DAYS_MS);

      let images = parseMediaArray(dto.images);
      let videos = parseMediaArray(dto.videos);

      if (files?.returnImages?.length) {
        if (files.returnImages.length > 6) {
          throw new BadRequestException('Tối đa 6 ảnh cho yêu cầu trả hàng');
        }
        // Validate toàn bộ ảnh trước khi nén in-place để tránh race ghi đè khi catch xóa file
        const validChecks = await Promise.allSettled(
          files.returnImages.map((file) => this.mediaService.ensureValidMedia(file.path, ['image'])),
        );
        const failedCheck = validChecks.find((r) => r.status === 'rejected');
        if (failedCheck && failedCheck.status === 'rejected') {
          throw failedCheck.reason;
        }
        const compressResults = await Promise.allSettled(
          files.returnImages.map(async (file) => {
            await this.mediaService.reencodeImageInPlace(file.path, { maxWidth: 1080, maxSizeMB: 2 });
            return `/uploads/returns/${file.filename}`;
          }),
        );
        const failedCompress = compressResults.find((r) => r.status === 'rejected');
        if (failedCompress && failedCompress.status === 'rejected') {
          throw failedCompress.reason;
        }
        images = compressResults
          .filter((r): r is PromiseFulfilledResult<string> => r.status === 'fulfilled')
          .map((r) => r.value);
      }

      if (files?.returnVideo?.length) {
        const videoFile = files.returnVideo[0];
        await this.mediaService.ensureValidMedia(videoFile.path, ['video']);
        videos = [`/uploads/returns/${videoFile.filename}`];
      }

      const returnCode = `RT${Math.floor(100000 + Math.random() * 900000)}`;
      const updated = await this.orderRepository.updateById(orderId, {
        $set: {
          orderStatus: OrderStatus.RETURNED,
          returnReason: dto.reason ?? '',
          returnImages: images,
          returnVideos: videos,
          returnStatus: ReturnStatus.PENDING,
          returnCode,
        },
      });
      if (!updated) {
        throw new NotFoundException('Không tìm thấy đơn hàng');
      }
      return updated;
    } catch (error) {
      await Promise.all(uploadedPaths.map((filePath) => this.mediaService.deleteFileIfExists(filePath)));
      throw error;
    }
  }

  async deleteOrder(orderId: string): Promise<{ message: string }> {
    const deleted = await this.orderRepository.deleteById(orderId);
    if (!deleted) {
      throw new NotFoundException('Không tìm thấy đơn hàng');
    }
    return { message: 'Đã xóa đơn hàng thành công' };
  }
}
