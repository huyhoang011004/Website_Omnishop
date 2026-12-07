import { Injectable, InternalServerErrorException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as crypto from 'crypto';
import { MoMoIpnPayload } from './dto/payment.dto';

interface MoMoConfig {
  partnerCode: string;
  accessKey: string;
  secretKey: string;
  endpoint: string;
  redirectUrl: string;
  ipnUrl: string;
}

@Injectable()
export class MoMoGatewayService {
  constructor(private readonly configService: ConfigService) {}

  private getConfig(): MoMoConfig {
    const partnerCode = this.configService.get<string>('MOMO_PARTNER_CODE');
    const accessKey = this.configService.get<string>('MOMO_ACCESS_KEY');
    const secretKey = this.configService.get<string>('MOMO_SECRET_KEY');

    if (!partnerCode || !accessKey || !secretKey) {
      throw new InternalServerErrorException('Chưa cấu hình đầy đủ thông tin kết nối MoMo');
    }

    const clientUrl = this.configService.get<string>('CLIENT_URL') || 'http://localhost:3000';
    const baseUrl = this.configService.get<string>('BASE_URL') || 'http://localhost:5000';

    return {
      partnerCode,
      accessKey,
      secretKey,
      endpoint:
        this.configService.get<string>('MOMO_ENDPOINT') ||
        'https://test-payment.momo.vn/v2/gateway/api/create',
      redirectUrl: `${clientUrl}/checkout/success`,
      ipnUrl: `${baseUrl}/api/v1/payment/momo/ipn`,
    };
  }

  async createPayment(params: {
    orderId: string;
    amount: number;
    orderInfo: string;
  }): Promise<{ resultCode?: number; payUrl?: string; deeplink?: string; qrCodeUrl?: string; message?: string }> {
    const cfg = this.getConfig();
    const requestId = `${params.orderId}_${Date.now()}`;
    const extraData = '';
    const requestType = 'payWithMethod';
    const redirectUrl = `${cfg.redirectUrl}?orderId=${params.orderId}&paymentMethod=MOMO&total=${params.amount}`;

    const rawSignature = [
      `accessKey=${cfg.accessKey}`,
      `amount=${params.amount}`,
      `extraData=${extraData}`,
      `ipnUrl=${cfg.ipnUrl}`,
      `orderId=${params.orderId}`,
      `orderInfo=${params.orderInfo}`,
      `partnerCode=${cfg.partnerCode}`,
      `redirectUrl=${redirectUrl}`,
      `requestId=${requestId}`,
      `requestType=${requestType}`,
    ].join('&');

    const signature = crypto
      .createHmac('sha256', cfg.secretKey)
      .update(rawSignature)
      .digest('hex');

    const response = await fetch(cfg.endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        partnerCode: cfg.partnerCode,
        partnerName: 'OmniShop',
        storeId: 'OmniShop',
        requestId,
        amount: params.amount,
        orderId: params.orderId,
        orderInfo: params.orderInfo,
        redirectUrl,
        ipnUrl: cfg.ipnUrl,
        lang: 'vi',
        requestType,
        autoCapture: true,
        extraData,
        signature,
      }),
      signal: AbortSignal.timeout(10000),
    });

    return (await response.json()) as {
      resultCode?: number;
      payUrl?: string;
      deeplink?: string;
      qrCodeUrl?: string;
      message?: string;
    };
  }

  verifyCallback(body: Partial<MoMoIpnPayload>): boolean {
    if (!body.signature) {
      return false;
    }
    const cfg = this.getConfig();
    const rawSignature = [
      `accessKey=${cfg.accessKey}`,
      `amount=${body.amount ?? ''}`,
      `extraData=${body.extraData ?? ''}`,
      `message=${body.message ?? ''}`,
      `orderId=${body.orderId ?? ''}`,
      `orderInfo=${body.orderInfo ?? ''}`,
      `orderType=${body.orderType ?? ''}`,
      `partnerCode=${body.partnerCode ?? ''}`,
      `payType=${body.payType ?? ''}`,
      `requestId=${body.requestId ?? ''}`,
      `responseTime=${body.responseTime ?? ''}`,
      `resultCode=${body.resultCode ?? ''}`,
      `transId=${body.transId ?? ''}`,
    ].join('&');

    const expectedSignature = crypto
      .createHmac('sha256', cfg.secretKey)
      .update(rawSignature)
      .digest('hex');

    return expectedSignature === body.signature;
  }
}
