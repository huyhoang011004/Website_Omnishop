import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Logger,
  Param,
  Post,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import {
  CalculateShippingFeeDto,
  GetDistrictsDto,
  GetOrderInfoParamsDto,
  GetWardsDto,
} from './dto/ghn.dto';
import { GhnService } from './ghn.service';

@Controller('ghn')
export class GhnController {
  private readonly logger = new Logger(GhnController.name);

  constructor(private readonly ghnService: GhnService) {}

  @Post('fee')
  @HttpCode(HttpStatus.OK)
  async calculateShippingFee(@Body() dto: CalculateShippingFeeDto) {
    try {
      const result = await this.ghnService.getShippingFee({
        fromDistrictId: dto.fromDistrictId,
        toDistrictId: dto.toDistrictId,
        toWardCode: dto.toWardCode,
        weight: dto.weight ?? 500,
        serviceType: dto.serviceType ?? null,
        insuredValue: dto.insuredValue ?? 0,
      });

      return {
        success: true,
        data: result,
      };
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unknown error';
      this.logger.warn(`Lỗi tính phí ship GHN: ${message}`);

      return {
        success: true,
        data: {
          fee: 30000,
          serviceName: 'GHN (fallback)',
          estimatedDeliveryTime: '',
          fallback: true,
        },
        message: 'Không thể lấy phí từ GHN, sử dụng phí mặc định',
      };
    }
  }

  @Get('provinces')
  async fetchProvinces() {
    return this.ghnService.getProvinces();
  }

  @Post('districts')
  @HttpCode(HttpStatus.OK)
  async fetchDistricts(@Body() dto: GetDistrictsDto) {
    return this.ghnService.getDistricts(dto.provinceId);
  }

  @Post('wards')
  @HttpCode(HttpStatus.OK)
  async fetchWards(@Body() dto: GetWardsDto) {
    return this.ghnService.getWards(dto.districtId);
  }

  @Get('order/:orderCode')
  @UseGuards(JwtAuthGuard)
  async fetchShippingOrderInfo(@Param() params: GetOrderInfoParamsDto) {
    return this.ghnService.getShippingOrderInfo(params.orderCode);
  }
}
