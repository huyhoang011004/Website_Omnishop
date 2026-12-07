import { Controller, Get } from '@nestjs/common';
import { FlashSaleService } from './flash-sale.service';

@Controller('flash-sales')
export class FlashSaleController {
  constructor(private readonly flashSaleService: FlashSaleService) {}

  @Get('current')
  async getCurrentFlashSale() {
    return this.flashSaleService.getCurrentFlashSale();
  }
}
