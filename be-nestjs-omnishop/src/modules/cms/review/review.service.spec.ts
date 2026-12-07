import { jest } from '@jest/globals';
import { BadRequestException, ForbiddenException, NotFoundException } from '@nestjs/common';
import type { Model } from 'mongoose';
import { Types } from 'mongoose';
import type { MediaService } from '../../../common/utils/media.service';
import { Account, AccountRole } from '../../auth-user/account/schemas/account.schema';
import { OrderRecord, ReviewRepository } from './repositories/review.repository';
import { ReviewService } from './review.service';
import { Review } from './schemas/review.schema';

type PaginatedReviews = {
  items: Review[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
};

describe('ReviewService', () => {
  let service: ReviewService;
  let reviewRepository: {
    productExists: jest.Mock<(...args: unknown[]) => Promise<boolean>>;
    findOrderById: jest.Mock<(...args: unknown[]) => Promise<OrderRecord | null>>;
    findExistingRootReview: jest.Mock<(...args: unknown[]) => Promise<Review | null>>;
    findById: jest.Mock<(...args: unknown[]) => Promise<Review | null>>;
    create: jest.Mock<(...args: unknown[]) => Promise<Review>>;
    updateById: jest.Mock<(...args: unknown[]) => Promise<Review | null>>;
    deleteById: jest.Mock<(...args: unknown[]) => Promise<Review | null>>;
    deleteMany: jest.Mock<(...args: unknown[]) => Promise<number>>;
    recalculateProductRatings: jest.Mock<
      (...args: unknown[]) => Promise<{ ratingsCount: number; ratingsAverage: number }>
    >;
    findRootReviewsByProduct: jest.Mock<(...args: unknown[]) => Promise<PaginatedReviews>>;
    findRepliesByParentIds: jest.Mock<(...args: unknown[]) => Promise<Review[]>>;
    findRootReviewsByOrder: jest.Mock<(...args: unknown[]) => Promise<Review[]>>;
  };

  const userId = new Types.ObjectId();
  const otherUserId = new Types.ObjectId();
  const adminId = new Types.ObjectId();
  const productId = new Types.ObjectId();
  const orderId = new Types.ObjectId();
  const reviewId = new Types.ObjectId();

  const makeAccount = (id: Types.ObjectId, role = AccountRole.USER): Account =>
    ({ _id: id, name: 'Tester', email: 'tester@test.com', role }) as Account;

  const makeReview = (overrides: Partial<Review> = {}): Review => ({
    _id: reviewId,
    product: productId,
    user: userId,
    order: orderId,
    parentId: null,
    rating: 5,
    content: 'Sản phẩm rất tốt',
    images: [],
    video: null,
    isApproved: true,
    ...overrides,
  });

  beforeEach(() => {
    reviewRepository = {
      productExists: jest.fn<(...args: unknown[]) => Promise<boolean>>().mockResolvedValue(true),
      findOrderById: jest.fn<(...args: unknown[]) => Promise<OrderRecord | null>>(),
      findExistingRootReview: jest
        .fn<(...args: unknown[]) => Promise<Review | null>>()
        .mockResolvedValue(null),
      findById: jest.fn<(...args: unknown[]) => Promise<Review | null>>(),
      create: jest.fn<(...args: unknown[]) => Promise<Review>>(),
      updateById: jest.fn<(...args: unknown[]) => Promise<Review | null>>(),
      deleteById: jest.fn<(...args: unknown[]) => Promise<Review | null>>(),
      deleteMany: jest.fn<(...args: unknown[]) => Promise<number>>().mockResolvedValue(0),
      recalculateProductRatings: jest
        .fn<(...args: unknown[]) => Promise<{ ratingsCount: number; ratingsAverage: number }>>()
        .mockResolvedValue({ ratingsCount: 1, ratingsAverage: 5 }),
      findRootReviewsByProduct: jest.fn<(...args: unknown[]) => Promise<PaginatedReviews>>(),
      findRepliesByParentIds: jest.fn<(...args: unknown[]) => Promise<Review[]>>(),
      findRootReviewsByOrder: jest.fn<(...args: unknown[]) => Promise<Review[]>>(),
    };

    const mediaService = {
      ensureValidMedia: jest.fn<(...args: unknown[]) => Promise<void>>().mockResolvedValue(undefined),
      compressImage: jest.fn<(...args: unknown[]) => Promise<void>>().mockResolvedValue(undefined),
      compressVideo: jest.fn<(...args: unknown[]) => Promise<void>>().mockResolvedValue(undefined),
    };

    service = new ReviewService(
      reviewRepository as unknown as ReviewRepository,
      mediaService as unknown as MediaService,
    );
  });

  it('ném ForbiddenException khi đánh giá hộ đơn hàng của người khác', async () => {
    reviewRepository.findOrderById.mockResolvedValue({
      _id: orderId,
      user: otherUserId,
      orderStatus: 'Đã giao',
      deliveredAt: new Date(),
    });

    await expect(
      service.createOrUpdateReview(
        String(productId),
        { orderId: String(orderId), rating: 5, content: 'Đánh giá hộ' },
        makeAccount(userId),
      ),
    ).rejects.toThrow(ForbiddenException);

    expect(reviewRepository.create).not.toHaveBeenCalled();
    expect(reviewRepository.recalculateProductRatings).not.toHaveBeenCalled();
  });

  it('ném BadRequestException khi đơn hàng chưa Đã giao hoặc quá hạn 30 ngày', async () => {
    const currentUser = makeAccount(userId);
    reviewRepository.findOrderById.mockResolvedValueOnce({
      _id: orderId,
      user: userId,
      orderStatus: 'Đang giao',
    });

    await expect(
      service.createOrUpdateReview(
        String(productId),
        { orderId: String(orderId), rating: 5, content: 'Chưa giao' },
        currentUser,
      ),
    ).rejects.toThrow(BadRequestException);

    reviewRepository.findOrderById.mockResolvedValueOnce({
      _id: orderId,
      user: userId,
      orderStatus: 'Đã giao',
      deliveredAt: new Date(Date.now() - 40 * 24 * 60 * 60 * 1000),
    });

    await expect(
      service.createOrUpdateReview(
        String(productId),
        { orderId: String(orderId), rating: 5, content: 'Quá 30 ngày' },
        currentUser,
      ),
    ).rejects.toThrow(BadRequestException);
  });

  it('tạo review gốc hợp lệ và tính lại ratingsAverage/ratingsCount trên Product', async () => {
    const created = makeReview();
    reviewRepository.findOrderById.mockResolvedValue({
      _id: orderId,
      user: userId,
      orderStatus: 'Đã giao',
      deliveredAt: new Date(),
    });
    reviewRepository.create.mockResolvedValue(created);

    const result = await service.createOrUpdateReview(
      String(productId),
      { orderId: String(orderId), rating: 5, content: 'Sản phẩm rất tốt' },
      makeAccount(userId),
    );

    expect(result.isUpdated).toBe(false);
    expect(result.isReply).toBe(false);
    expect(result.review).toEqual(created);
    expect(reviewRepository.recalculateProductRatings).toHaveBeenCalledWith(productId);
  });

  it('cập nhật review đã tồn tại và tính lại ratingsAverage/ratingsCount trên Product', async () => {
    const existing = makeReview({ rating: 4 });
    const updated = makeReview({ rating: 5, content: 'Sửa lại 5 sao' });

    reviewRepository.findOrderById.mockResolvedValue({
      _id: orderId,
      user: userId,
      orderStatus: 'Đã giao',
      deliveredAt: new Date(),
    });
    reviewRepository.findExistingRootReview.mockResolvedValue(existing);
    reviewRepository.updateById.mockResolvedValue(updated);

    const result = await service.createOrUpdateReview(
      String(productId),
      { orderId: String(orderId), rating: 5, content: 'Sửa lại 5 sao' },
      makeAccount(userId),
    );

    expect(result.isUpdated).toBe(true);
    expect(result.review).toEqual(updated);
    expect(reviewRepository.recalculateProductRatings).toHaveBeenCalledWith(productId);
  });

  it('xóa review gốc sẽ xóa replies con và tính lại ratingsAverage/ratingsCount', async () => {
    const rootReview = makeReview({ parentId: null });
    reviewRepository.findById.mockResolvedValue(rootReview);
    reviewRepository.deleteById.mockResolvedValue(rootReview);

    await service.deleteReview(String(reviewId), makeAccount(userId));

    expect(reviewRepository.deleteMany).toHaveBeenCalledWith({ parentId: rootReview._id });
    expect(reviewRepository.recalculateProductRatings).toHaveBeenCalledWith(productId);
  });

  it('ném ForbiddenException khi người khác xóa review, cho phép ADMIN xóa, NotFoundException nếu không tồn tại', async () => {
    const rootReview = makeReview({ user: userId, parentId: null });
    reviewRepository.findById.mockResolvedValueOnce(rootReview);
    await expect(
      service.deleteReview(String(reviewId), makeAccount(otherUserId, AccountRole.USER)),
    ).rejects.toThrow(ForbiddenException);

    reviewRepository.findById.mockResolvedValueOnce(rootReview);
    reviewRepository.deleteById.mockResolvedValueOnce(rootReview);
    await expect(
      service.deleteReview(String(reviewId), makeAccount(adminId, AccountRole.ADMIN)),
    ).resolves.toBeUndefined();

    reviewRepository.findById.mockResolvedValueOnce(null);
    await expect(service.deleteReview(String(reviewId), makeAccount(userId))).rejects.toThrow(
      NotFoundException,
    );
  });

  it('ReviewRepository.recalculateProductRatings tính đúng ratingsCount và ratingsAverage', async () => {
    const updateOne = jest.fn<(...args: unknown[]) => Promise<unknown>>().mockResolvedValue({});
    const aggregate = jest
      .fn<(...args: unknown[]) => Promise<Array<{ _id: Types.ObjectId; nRating: number; avgRating: number }>>>()
      .mockResolvedValue([{ _id: productId, nRating: 3, avgRating: 4.6666 }]);

    const fakeModel = {
      aggregate,
      db: { collection: jest.fn().mockReturnValue({ updateOne }) },
    } as unknown as Model<Review>;

    const repo = new ReviewRepository(fakeModel);
    const stats = await repo.recalculateProductRatings(productId);

    expect(stats).toEqual({ ratingsCount: 3, ratingsAverage: 4.7 });
    expect(updateOne).toHaveBeenCalledWith(
      { _id: productId },
      { $set: { ratingsCount: 3, ratingsAverage: 4.7 } },
    );
  });
});
