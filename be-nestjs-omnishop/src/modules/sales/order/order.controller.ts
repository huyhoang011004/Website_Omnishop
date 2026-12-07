import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Put,
  Query,
  UploadedFiles,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileFieldsInterceptor } from '@nestjs/platform-express';
import { BranchScopeGuard } from '../../../common/guards/branch-scope.guard';
import { CurrentUser } from '../../../common/guards/current-user.decorator';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { Roles } from '../../../common/guards/roles.decorator';
import { RolesGuard } from '../../../common/guards/roles.guard';
import { ScopedBranchId } from '../../../common/guards/scoped-branch.decorator';
import { ParseObjectIdPipe } from '../../../common/pipes/parse-object-id.pipe';
import { Account, AccountRole } from '../../auth-user/account/schemas/account.schema';
import {
  CheckoutPreviewDto,
  CreateOrderDto,
  MarkOrderPaidDto,
  QueryOrdersDto,
  ReturnOrderDto,
  TrackOrderDto,
  UpdateOrderStatusDto,
} from './dto/order.dto';
import { createOrderReturnUploadOptions } from './helpers/order-return-upload.config';
import { OrderLifecycleService } from './order-lifecycle.service';
import { OrderQueryService } from './order-query.service';
import { OrderReturnService, type UploadedOrderReturnFiles } from './order-return.service';

@Controller('orders')
export class OrderController {
  constructor(
    private readonly orderLifecycleService: OrderLifecycleService,
    private readonly orderQueryService: OrderQueryService,
    private readonly orderReturnService: OrderReturnService,
  ) {}

  @Post()
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.CREATED)
  async createOrder(@CurrentUser() user: Account, @Body() dto: CreateOrderDto) {
    return this.orderLifecycleService.createOrder(dto, user);
  }

  @Post('preview')
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.OK)
  async checkoutPreview(@CurrentUser() user: Account, @Body() dto: CheckoutPreviewDto) {
    return this.orderQueryService.checkoutPreview(String(user._id), dto);
  }

  @Get('search')
  @UseGuards(JwtAuthGuard)
  async searchOrders(@CurrentUser() user: Account, @Query('q') q?: string) {
    return this.orderQueryService.searchOrders(q, user);
  }

  @Get('track')
  async trackOrderPublic(@Query() query: TrackOrderDto) {
    return this.orderQueryService.trackOrderPublic(query.orderId, query.phone);
  }

  @Get('myorders')
  @UseGuards(JwtAuthGuard)
  async getMyOrders(@CurrentUser() user: Account) {
    return this.orderQueryService.getMyOrders(String(user._id));
  }

  @Get()
  @UseGuards(JwtAuthGuard, RolesGuard, BranchScopeGuard)
  @Roles(AccountRole.ADMIN, AccountRole.BRANCH_MANAGER, AccountRole.STAFF)
  async getAllOrders(
    @Query() query: QueryOrdersDto,
    @ScopedBranchId() scopedBranchId?: string,
  ) {
    return this.orderQueryService.getAllOrders(query, scopedBranchId);
  }

  @Put(':id/pay')
  @UseGuards(JwtAuthGuard, RolesGuard, BranchScopeGuard)
  @Roles(AccountRole.ADMIN, AccountRole.BRANCH_MANAGER, AccountRole.STAFF)
  async updateOrderToPaid(
    @Param('id', ParseObjectIdPipe) id: string,
    @Body() dto: MarkOrderPaidDto,
    @ScopedBranchId() scopedBranchId?: string,
  ) {
    return this.orderLifecycleService.updateOrderToPaid(id, dto, scopedBranchId);
  }

  @Put(':id/cancel')
  @UseGuards(JwtAuthGuard)
  async cancelOrder(
    @Param('id', ParseObjectIdPipe) id: string,
    @CurrentUser() user: Account,
  ) {
    return this.orderLifecycleService.cancelOrder(id, user);
  }

  @Put(':id/receive')
  @UseGuards(JwtAuthGuard)
  async confirmOrderReceived(
    @Param('id', ParseObjectIdPipe) id: string,
    @CurrentUser() user: Account,
  ) {
    return this.orderReturnService.confirmOrderReceived(id, String(user._id));
  }

  @Put(':id/return')
  @UseGuards(JwtAuthGuard)
  @UseInterceptors(
    FileFieldsInterceptor(
      [
        { name: 'returnImages', maxCount: 6 },
        { name: 'returnVideo', maxCount: 1 },
      ],
      createOrderReturnUploadOptions(),
    ),
  )
  async requestOrderReturn(
    @Param('id', ParseObjectIdPipe) id: string,
    @CurrentUser() user: Account,
    @Body() dto: ReturnOrderDto,
    @UploadedFiles() files?: UploadedOrderReturnFiles,
  ) {
    return this.orderReturnService.requestOrderReturn(id, String(user._id), dto, files);
  }

  @Put(':id/status')
  @UseGuards(JwtAuthGuard, RolesGuard, BranchScopeGuard)
  @Roles(AccountRole.ADMIN, AccountRole.BRANCH_MANAGER, AccountRole.STAFF)
  async updateOrderStatus(
    @Param('id', ParseObjectIdPipe) id: string,
    @Body() dto: UpdateOrderStatusDto,
    @ScopedBranchId() scopedBranchId?: string,
  ) {
    return this.orderLifecycleService.updateOrderStatus(id, dto, scopedBranchId);
  }

  @Put(':id/deliver')
  @UseGuards(JwtAuthGuard, RolesGuard, BranchScopeGuard)
  @Roles(AccountRole.ADMIN, AccountRole.BRANCH_MANAGER, AccountRole.STAFF)
  async updateOrderToDelivered(
    @Param('id', ParseObjectIdPipe) id: string,
    @ScopedBranchId() scopedBranchId?: string,
  ) {
    return this.orderLifecycleService.updateOrderToDelivered(id, scopedBranchId);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(AccountRole.ADMIN)
  async deleteOrder(@Param('id', ParseObjectIdPipe) id: string) {
    return this.orderReturnService.deleteOrder(id);
  }
}
