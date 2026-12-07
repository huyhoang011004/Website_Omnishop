import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  Query,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { CurrentUser } from '../../../common/guards/current-user.decorator';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { Account } from '../../auth-user/account/schemas/account.schema';
import { CreatePaymentDto, MoMoIpnPayload } from './dto/payment.dto';
import { PaymentService } from './payment.service';

@Controller('payment')
export class PaymentController {
  constructor(private readonly paymentService: PaymentService) {}

  @Post('momo')
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.OK)
  async createMoMoOrder(@CurrentUser() user: Account, @Body() dto: CreatePaymentDto) {
    return this.paymentService.createMoMoOrder(dto.orderId, String(user._id));
  }

  @Post('vnpay')
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.OK)
  async createVNPayOrder(
    @CurrentUser() user: Account,
    @Body() dto: CreatePaymentDto,
    @Req() req: Request,
  ) {
    const forwarded = req.headers['x-forwarded-for'];
    const ipAddr =
      (Array.isArray(forwarded) ? forwarded[0] : forwarded) ||
      req.socket?.remoteAddress ||
      '127.0.0.1';
    return this.paymentService.createVNPayOrder(dto.orderId, String(user._id), ipAddr);
  }

  @Post('momo/ipn')
  async handleMoMoIPN(@Body() body: MoMoIpnPayload, @Res() res: Response) {
    const result = await this.paymentService.handleMoMoIPN(body);
    return res.status(HttpStatus.OK).json(result);
  }

  @Get('vnpay/ipn')
  async handleVNPayIPN(@Query() query: Record<string, unknown>, @Res() res: Response) {
    const result = await this.paymentService.handleVNPayIPN(query);
    return res.status(HttpStatus.OK).json(result);
  }

  @Get('vnpay/return')
  async handleVNPayReturn(@Query() query: Record<string, unknown>) {
    return this.paymentService.handleVNPayReturn(query);
  }

  @Get('momo/return')
  async handleMoMoReturn(@Query() query: Record<string, unknown>) {
    return this.paymentService.handleMoMoReturn(query);
  }
}
