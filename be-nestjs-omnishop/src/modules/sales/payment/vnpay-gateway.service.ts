import { Injectable, InternalServerErrorException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as crypto from 'crypto';
import * as querystring from 'querystring';
import { formatVnPayDate, getVnNow } from '../../../common/utils/vn-date.helper';

interface VnPayConfig {
  tmnCode: string;
  hashSecret: string;
  url: string;
  returnUrl: string;
}

function encodeVnPayParam(str: string): string {
  return encodeURIComponent(str).replace(/%20/g, '+');
}

function sortObject(obj: Record<string, string | number>): Record<string, string | number> {
  const sorted: Record<string, string | number> = {};
  for (const key of Object.keys(obj).sort()) {
    sorted[key] = obj[key];
  }
  return sorted;
}

@Injectable()
export class VnPayGatewayService {
  constructor(private readonly configService: ConfigService) {}

  private getConfig(): VnPayConfig {
    const tmnCode = this.configService.get<string>('VNPAY_TMN_CODE');
    const hashSecret = this.configService.get<string>('VNPAY_HASH_SECRET');

    if (!tmnCode || !hashSecret) {
      throw new InternalServerErrorException('Chưa cấu hình đầy đủ thông tin kết nối VNPay');
    }

    const clientUrl = this.configService.get<string>('CLIENT_URL') || 'http://localhost:3000';
    return {
      tmnCode,
      hashSecret,
      url:
        this.configService.get<string>('VNPAY_URL') ||
        'https://sandbox.vnpayment.vn/paymentv2/vpcpay.html',
      returnUrl: `${clientUrl}/checkout/success`,
    };
  }

  createPayment(params: {
    orderId: string;
    amount: number;
    orderInfo: string;
    ipAddr: string;
  }): { paymentUrl: string } {
    const cfg = this.getConfig();
    const now = getVnNow();
    const createDate = formatVnPayDate(now);
    const expireDate = formatVnPayDate(new Date(now.getTime() + 15 * 60 * 1000));

    const vnpParams: Record<string, string | number> = {
      vnp_Version: '2.1.0',
      vnp_Command: 'pay',
      vnp_TmnCode: cfg.tmnCode,
      vnp_Locale: 'vn',
      vnp_CurrCode: 'VND',
      vnp_TxnRef: params.orderId,
      vnp_OrderInfo: params.orderInfo || `Thanh toan don hang ${params.orderId}`,
      vnp_OrderType: 'other',
      vnp_Amount: Math.round(params.amount) * 100,
      vnp_ReturnUrl: `${cfg.returnUrl}?orderId=${params.orderId}&paymentMethod=VNPAY&total=${params.amount}`,
      vnp_IpAddr: params.ipAddr || '127.0.0.1',
      vnp_CreateDate: createDate,
      vnp_ExpireDate: expireDate,
    };

    const sortedParams = sortObject(vnpParams);
    const signData = querystring.stringify(sortedParams, '&', '=', {
      encodeURIComponent: encodeVnPayParam,
    });

    const signed = crypto
      .createHmac('sha512', cfg.hashSecret)
      .update(Buffer.from(signData, 'utf-8'))
      .digest('hex');

    sortedParams.vnp_SecureHash = signed;
    const paymentUrl = `${cfg.url}?${querystring.stringify(sortedParams, '&', '=', {
      encodeURIComponent: encodeVnPayParam,
    })}`;

    return { paymentUrl };
  }

  verifyCallback(query: Record<string, unknown>): boolean {
    const secureHash = typeof query.vnp_SecureHash === 'string' ? query.vnp_SecureHash : '';
    if (!secureHash) {
      return false;
    }

    const cfg = this.getConfig();
    const params: Record<string, string | number> = {};
    for (const [key, value] of Object.entries(query)) {
      if (!key.startsWith('vnp_') || key === 'vnp_SecureHash' || key === 'vnp_SecureHashType') {
        continue;
      }
      if (typeof value === 'string' || typeof value === 'number') {
        params[key] = value;
      }
    }

    const sortedParams = sortObject(params);
    const signData = querystring.stringify(sortedParams, '&', '=', {
      encodeURIComponent: encodeVnPayParam,
    });

    const signed = crypto
      .createHmac('sha512', cfg.hashSecret)
      .update(Buffer.from(signData, 'utf-8'))
      .digest('hex');

    return secureHash === signed;
  }
}
