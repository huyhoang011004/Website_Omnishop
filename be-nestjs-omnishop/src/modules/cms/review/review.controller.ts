import {
  Body,
  Controller,
  Delete,
  Get,
  HttpStatus,
  Param,
  Post,
  Query,
  Res,
  UploadedFiles,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileFieldsInterceptor } from '@nestjs/platform-express';
import type { Response } from 'express';
import { CurrentUser } from '../../../common/guards/current-user.decorator';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { ParseObjectIdPipe } from '../../../common/pipes/parse-object-id.pipe';
import { Account } from '../../auth-user/account/schemas/account.schema';
import { CreateReviewDto, QueryProductReviewsDto } from './dto/review.dto';
import { createReviewUploadOptions } from './review-upload.config';
import { ReviewService, type UploadedReviewFiles } from './review.service';

@Controller('reviews')
export class ReviewController {
  constructor(private readonly reviewService: ReviewService) {}

  @Get('product/:productId')
  async getReviewsByProduct(
    @Param('productId', ParseObjectIdPipe) productId: string,
    @Query() query: QueryProductReviewsDto,
  ) {
    const { items, pagination } = await this.reviewService.getReviewsByProduct(
      productId,
      query,
    );
    return {
      success: true,
      pagination,
      data: items,
    };
  }

  @Get('order/:orderId')
  @UseGuards(JwtAuthGuard)
  async getReviewsByOrder(
    @Param('orderId', ParseObjectIdPipe) orderId: string,
    @CurrentUser() currentUser: Account,
  ) {
    const data = await this.reviewService.getReviewsByOrder(orderId, currentUser);
    return {
      success: true,
      data,
    };
  }

  @Post('product/:productId')
  @UseGuards(JwtAuthGuard)
  @UseInterceptors(
    FileFieldsInterceptor(
      [
        { name: 'reviewImages', maxCount: 6 },
        { name: 'reviewVideo', maxCount: 1 },
      ],
      createReviewUploadOptions(),
    ),
  )
  async createReview(
    @Param('productId', ParseObjectIdPipe) productId: string,
    @Body() dto: CreateReviewDto,
    @CurrentUser() currentUser: Account,
    @UploadedFiles() files: UploadedReviewFiles,
    @Res({ passthrough: true }) res: Response,
  ) {
    const { review, isUpdated, isReply } = await this.reviewService.createOrUpdateReview(
      productId,
      dto,
      currentUser,
      files,
    );

    res.status(isUpdated ? HttpStatus.OK : HttpStatus.CREATED);

    let message = 'Đánh giá sản phẩm thành công';
    if (isReply) {
      message = 'Phản hồi thành công';
    } else if (isUpdated) {
      message = 'Sửa đánh giá sản phẩm thành công';
    }

    return {
      success: true,
      message,
      data: review,
    };
  }

  @Delete(':reviewId')
  @UseGuards(JwtAuthGuard)
  async deleteReview(
    @Param('reviewId', ParseObjectIdPipe) reviewId: string,
    @CurrentUser() currentUser: Account,
  ) {
    await this.reviewService.deleteReview(reviewId, currentUser);
    return {
      success: true,
      message: 'Xóa bình luận thành công',
    };
  }
}
