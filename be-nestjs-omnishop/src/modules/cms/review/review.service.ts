import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { Types } from 'mongoose';
import { MediaService } from '../../../common/utils/media.service';
import { Account, AccountRole } from '../../auth-user/account/schemas/account.schema';
import { CreateReviewDto, QueryProductReviewsDto } from './dto/review.dto';
import { ReviewRepository } from './repositories/review.repository';
import {
  cleanupReviewUploadedFiles,
  processReviewImages,
  processReviewVideo,
} from './review-media.util';
import { Review } from './schemas/review.schema';

export interface UploadedReviewFiles {
  reviewImages?: Express.Multer.File[];
  reviewVideo?: Express.Multer.File[];
}

export interface ReviewWithReplies extends Review {
  replies: Review[];
}

export interface ReviewPaginationMeta {
  totalItems: number;
  totalPages: number;
  currentPage: number;
  limit: number;
}

const THIRTY_DAYS_MS = 30 * 24 * 60 * 60 * 1000;

@Injectable()
export class ReviewService {
  private readonly logger = new Logger(ReviewService.name);

  constructor(
    private readonly reviewRepository: ReviewRepository,
    private readonly mediaService: MediaService,
  ) {}

  async createOrUpdateReview(
    productId: string,
    dto: CreateReviewDto,
    currentUser: Account,
    files?: UploadedReviewFiles,
  ): Promise<{ review: Review; isUpdated: boolean; isReply: boolean }> {
    try {
      const productExists = await this.reviewRepository.productExists(productId);
      if (!productExists) {
        throw new NotFoundException('Không tìm thấy sản phẩm này');
      }

      const productObjectId = new Types.ObjectId(productId);

      if (dto.parentId) {
        const parentReview = await this.reviewRepository.findById(dto.parentId);
        if (!parentReview) {
          throw new NotFoundException('Bình luận gốc không tồn tại');
        }
        if (String(parentReview.product) !== productId) {
          throw new BadRequestException('Bình luận gốc không thuộc sản phẩm này');
        }

        const images = await processReviewImages(
          this.mediaService,
          this.logger,
          files?.reviewImages,
          dto.images,
        );
        const videoUrl = await processReviewVideo(
          this.mediaService,
          this.logger,
          files?.reviewVideo?.[0],
        );

        const reply = await this.reviewRepository.create({
          product: productObjectId,
          user: currentUser._id,
          content: dto.content,
          images,
          video: videoUrl,
          parentId: new Types.ObjectId(dto.parentId),
        });

        return { review: reply, isUpdated: false, isReply: true };
      }

      if (!dto.orderId) {
        throw new BadRequestException('Yêu cầu mã đơn hàng để gửi đánh giá');
      }
      if (dto.rating === undefined) {
        throw new BadRequestException('Vui lòng chọn số sao đánh giá');
      }

      const order = await this.reviewRepository.findOrderById(dto.orderId);
      if (!order) {
        throw new NotFoundException('Không tìm thấy đơn hàng tương ứng');
      }
      if (String(order.user) !== String(currentUser._id)) {
        throw new ForbiddenException('Bạn không có quyền đánh giá đơn hàng của người khác');
      }
      if (order.orderStatus !== 'Đã giao') {
        throw new BadRequestException('Đơn hàng chưa ở trạng thái Đã giao');
      }

      const isAfter30Days = order.deliveredAt
        ? Date.now() - new Date(order.deliveredAt).getTime() > THIRTY_DAYS_MS
        : false;
      if (isAfter30Days) {
        throw new BadRequestException(
          'Đã quá thời hạn 30 ngày kể từ lúc nhận hàng, không thể viết hoặc sửa đánh giá',
        );
      }

      const images = await processReviewImages(
        this.mediaService,
        this.logger,
        files?.reviewImages,
        dto.images,
      );
      const videoUrl = await processReviewVideo(
        this.mediaService,
        this.logger,
        files?.reviewVideo?.[0],
      );

      const existingReview = await this.reviewRepository.findExistingRootReview(
        dto.orderId,
        productId,
        String(currentUser._id),
      );

      if (existingReview) {
        const updated = await this.reviewRepository.updateById(existingReview._id, {
          rating: dto.rating,
          content: dto.content,
          images: images.length > 0 ? images : existingReview.images,
          ...(videoUrl !== null ? { video: videoUrl } : {}),
        });
        await this.reviewRepository.recalculateProductRatings(productObjectId);
        return {
          review: updated ?? existingReview,
          isUpdated: true,
          isReply: false,
        };
      }

      try {
        const created = await this.reviewRepository.create({
          product: productObjectId,
          user: currentUser._id,
          order: new Types.ObjectId(dto.orderId),
          rating: dto.rating,
          content: dto.content,
          images,
          video: videoUrl,
          parentId: null,
        });
        await this.reviewRepository.recalculateProductRatings(productObjectId);
        return { review: created, isUpdated: false, isReply: false };
      } catch (error: unknown) {
        if (
          typeof error === 'object' &&
          error !== null &&
          'code' in error &&
          (error as { code: unknown }).code === 11000
        ) {
          throw new BadRequestException('Bạn đã đánh giá sản phẩm này cho đơn hàng này rồi');
        }
        throw error;
      }
    } catch (error) {
      cleanupReviewUploadedFiles(files);
      throw error;
    }
  }

  async getReviewsByProduct(
    productId: string,
    query: QueryProductReviewsDto,
  ): Promise<{ items: ReviewWithReplies[]; pagination: ReviewPaginationMeta }> {
    const page = query.page ?? 1;
    const limit = query.limit ?? 5;

    const rootResult = await this.reviewRepository.findRootReviewsByProduct(
      productId,
      page,
      limit,
    );
    const rootIds = rootResult.items.map((review) => review._id);
    const replies = await this.reviewRepository.findRepliesByParentIds(rootIds);

    const reviewTree: ReviewWithReplies[] = rootResult.items.map((review) => ({
      ...review,
      replies: replies.filter((reply) => String(reply.parentId) === String(review._id)),
    }));

    return {
      items: reviewTree,
      pagination: {
        totalItems: rootResult.total,
        totalPages: Math.ceil(rootResult.total / rootResult.limit),
        currentPage: rootResult.page,
        limit: rootResult.limit,
      },
    };
  }

  async getReviewsByOrder(orderId: string, currentUser: Account): Promise<Review[]> {
    return this.reviewRepository.findRootReviewsByOrder(orderId, String(currentUser._id));
  }

  async deleteReview(reviewId: string, currentUser: Account): Promise<void> {
    const review = await this.reviewRepository.findById(reviewId);
    if (!review) {
      throw new NotFoundException('Không tìm thấy bình luận này');
    }

    const isOwner = String(review.user) === String(currentUser._id);
    const isAdmin = currentUser.role === AccountRole.ADMIN;
    if (!isOwner && !isAdmin) {
      throw new ForbiddenException('Bạn không có quyền xóa bình luận này');
    }

    await this.reviewRepository.deleteById(reviewId);

    if (review.parentId === null) {
      await this.reviewRepository.deleteMany({ parentId: review._id });
      await this.reviewRepository.recalculateProductRatings(review.product);
    }
  }
}
