import { Body, Controller, Get, Param, Post, Put, Query, UseGuards } from '@nestjs/common';
import { CurrentUser } from '../../../common/guards/current-user.decorator';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { Roles } from '../../../common/guards/roles.decorator';
import { RolesGuard } from '../../../common/guards/roles.guard';
import { ParseObjectIdPipe } from '../../../common/pipes/parse-object-id.pipe';
import { Account, AccountRole } from '../../auth-user/account/schemas/account.schema';
import {
  CreateStockReceiptDto,
  UpdateProductStockDto,
  UpdateThresholdDto,
} from './dto/inventory-mutation.dto';
import {
  GetLowStockQueryDto,
  GetOutOfStockQueryDto,
  GetProductsByBranchQueryDto,
  GetStockReceiptsQueryDto,
} from './dto/inventory-query.dto';
import { InventoryQueryService } from './inventory-query.service';
import { InventoryReceiptService } from './inventory-receipt.service';

@Controller('inventory')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(AccountRole.ADMIN, AccountRole.STAFF)
export class InventoryController {
  constructor(
    private readonly inventoryQueryService: InventoryQueryService,
    private readonly inventoryReceiptService: InventoryReceiptService,
  ) {}

  @Get('low-stock')
  async getLowStockProducts(@Query() query: GetLowStockQueryDto) {
    const result = await this.inventoryQueryService.getLowStockProducts(query);
    return {
      success: true,
      message: `Lấy danh sách sản phẩm sắp hết hàng (tồn kho <= ${result.threshold}) thành công`,
      pagination: result.pagination,
      data: result.products,
      currentThreshold: result.currentConfig.lowStockThreshold,
    };
  }

  @Get('out-of-stock')
  async getOutOfStockProducts(@Query() query: GetOutOfStockQueryDto) {
    const result = await this.inventoryQueryService.getOutOfStockProducts(query);
    return {
      success: true,
      message: 'Lấy danh sách sản phẩm hết hàng thành công',
      pagination: result.pagination,
      data: result.products,
    };
  }

  @Get('by-branch')
  async getProductsByBranch(@Query() query: GetProductsByBranchQueryDto) {
    const result = await this.inventoryQueryService.getProductsByBranch(query);
    return {
      success: true,
      message: 'Lấy danh sách sản phẩm theo chi nhánh thành công',
      pagination: result.pagination,
      data: result.products,
    };
  }

  @Get('threshold')
  async getLowStockThreshold() {
    const data = await this.inventoryQueryService.getLowStockThreshold();
    return {
      success: true,
      message: 'Lấy cấu hình ngưỡng cảnh báo thành công',
      data,
    };
  }

  @Put('threshold')
  async updateLowStockThreshold(@Body() dto: UpdateThresholdDto) {
    const data = await this.inventoryQueryService.updateLowStockThreshold(dto.threshold);
    return {
      success: true,
      message: 'Cập nhật ngưỡng cảnh báo thành công',
      data,
    };
  }

  @Put('update-stock')
  async updateProductStock(@Body() dto: UpdateProductStockDto) {
    const data = await this.inventoryQueryService.updateProductStock(
      dto.productId,
      dto.variantIndex,
      dto.branchId,
      dto.newStock,
    );
    return {
      success: true,
      message: 'Cập nhật tồn kho thành công',
      data,
    };
  }

  @Get('stock-receipts')
  async getStockReceipts(@Query() query: GetStockReceiptsQueryDto) {
    const result = await this.inventoryReceiptService.getStockReceipts(query);
    return {
      success: true,
      message: 'Lấy danh sách phiếu nhập kho thành công',
      pagination: result.pagination,
      data: result.receipts,
    };
  }

  @Post('stock-receipts')
  async createStockReceipt(
    @Body() dto: CreateStockReceiptDto,
    @CurrentUser() user?: Account | null,
  ) {
    const data = await this.inventoryReceiptService.createStockReceipt(dto, user?._id);
    return {
      success: true,
      message: 'Tạo phiếu nhập kho thành công',
      data,
    };
  }

  @Put('stock-receipts/:receiptId/cancel')
  async cancelStockReceipt(@Param('receiptId', ParseObjectIdPipe) receiptId: string) {
    const data = await this.inventoryReceiptService.cancelStockReceipt(receiptId);
    return {
      success: true,
      message: 'Huỷ phiếu nhập kho thành công',
      data,
    };
  }
}
