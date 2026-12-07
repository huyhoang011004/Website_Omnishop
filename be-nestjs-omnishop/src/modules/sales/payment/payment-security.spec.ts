import { jest } from '@jest/globals';
import { BadRequestException } from '@nestjs/common';
import type { ConfigService } from '@nestjs/config';
import * as crypto from 'crypto';
import { Types } from 'mongoose';
import { formatVnPayDate } from '../../../common/utils/vn-date.helper';
import { OrderRepository } from '../order/repositories/order.repository';
import { Order, OrderStatus } from '../order/schemas/order.schema';
import type { MoMoGatewayService as MoMoGatewayType } from './momo-gateway.service';
import type { PaymentService as PaymentServiceType } from './payment.service';
import type { VnPayGatewayService as VnPayGatewayType } from './vnpay-gateway.service';

jest.unstable_mockModule('@nestjs/config', () => ({
  ConfigService: class ConfigService {},
}));

let MoMoGatewayCtor: typeof MoMoGatewayType;
let VnPayGatewayCtor: typeof VnPayGatewayType;
let PaymentServiceCtor: typeof PaymentServiceType;

beforeAll(async () => {
  ({ MoMoGatewayService: MoMoGatewayCtor } = await import('./momo-gateway.service'));
  ({ VnPayGatewayService: VnPayGatewayCtor } = await import('./vnpay-gateway.service'));
  ({ PaymentService: PaymentServiceCtor } = await import('./payment.service'));
});

describe('Payment Security [Spec-locked]', () => {
  const orderId = new Types.ObjectId().toHexString();
  const momoAccessKey = 'TEST_ACCESS_KEY';
  const momoSecretKey = 'TEST_MOMO_SECRET';
  const vnpaySecret = 'TEST_VNPAY_SECRET';

  let configService: ConfigService;
  let orderRepo: jest.Mocked<OrderRepository>;
  let momoGateway: MoMoGatewayType;
  let vnpayGateway: VnPayGatewayType;
  let paymentService: PaymentServiceType;

  beforeEach(() => {
    configService = {
      get: jest.fn((key: string) => {
        const map: Record<string, string> = {
          MOMO_PARTNER_CODE: 'MOMO_TEST',
          MOMO_ACCESS_KEY: momoAccessKey,
          MOMO_SECRET_KEY: momoSecretKey,
          VNPAY_TMN_CODE: 'TMN_TEST',
          VNPAY_HASH_SECRET: vnpaySecret,
          CLIENT_URL: 'http://localhost:3000',
          BASE_URL: 'http://localhost:5000',
        };
        return map[key];
      }),
    } as unknown as ConfigService;

    orderRepo = {
      findById: jest.fn(),
      atomicMarkPaid: jest.fn(),
      updateById: jest.fn(),
    } as unknown as jest.Mocked<OrderRepository>;

    momoGateway = new MoMoGatewayCtor(configService);
    vnpayGateway = new VnPayGatewayCtor(configService);
    paymentService = new PaymentServiceCtor(orderRepo, momoGateway, vnpayGateway);
  });

  function signMoMo(body: Record<string, unknown>): string {
    const raw = [
      `accessKey=${momoAccessKey}`,
      `amount=${body.amount}`,
      `extraData=${body.extraData ?? ''}`,
      `message=${body.message}`,
      `orderId=${body.orderId}`,
      `orderInfo=${body.orderInfo}`,
      `orderType=${body.orderType}`,
      `partnerCode=${body.partnerCode}`,
      `payType=${body.payType}`,
      `requestId=${body.requestId}`,
      `responseTime=${body.responseTime}`,
      `resultCode=${body.resultCode}`,
      `transId=${body.transId}`,
    ].join('&');
    return crypto.createHmac('sha256', momoSecretKey).update(raw).digest('hex');
  }

  it('(a) rejects Return URL with missing/invalid HMAC and never sets isPaid=true', async () => {
    await expect(
      paymentService.handleVNPayReturn({
        vnp_TxnRef: orderId,
        vnp_ResponseCode: '00',
        vnp_Amount: '10000000',
      }),
    ).rejects.toThrow(BadRequestException);

    await expect(
      paymentService.handleMoMoReturn({
        orderId,
        resultCode: '0',
      }),
    ).rejects.toThrow(BadRequestException);

    expect(orderRepo.atomicMarkPaid).not.toHaveBeenCalled();
    expect(orderRepo.updateById).not.toHaveBeenCalled();
  });

  it('(b) MoMo IPN rejects mismatched amount with 400 and is idempotent on duplicate calls', async () => {
    orderRepo.findById.mockResolvedValue({
      _id: new Types.ObjectId(orderId),
      totalPrice: 10000000,
      isPaid: false,
      orderStatus: OrderStatus.PENDING,
    } as unknown as Order);

    const badAmountBody = {
      partnerCode: 'MOMO_TEST',
      orderId,
      requestId: `${orderId}_1`,
      amount: 1000, // forged lower amount
      orderInfo: 'Pay',
      orderType: 'momo_wallet',
      transId: 123456,
      resultCode: 0,
      message: 'Success',
      payType: 'qr',
      responseTime: 1700000000,
      extraData: '',
      signature: '',
    };
    badAmountBody.signature = signMoMo(badAmountBody);

    await expect(paymentService.handleMoMoIPN(badAmountBody)).rejects.toThrow(BadRequestException);
    expect(orderRepo.atomicMarkPaid).not.toHaveBeenCalled();

    // Valid amount, called twice -> atomicMarkPaid handles idempotency cleanly
    const validBody = { ...badAmountBody, amount: 10000000 };
    validBody.signature = signMoMo(validBody);

    orderRepo.atomicMarkPaid
      .mockResolvedValueOnce({ _id: new Types.ObjectId(orderId), isPaid: true } as unknown as Order)
      .mockResolvedValueOnce(null);

    const first = await paymentService.handleMoMoIPN(validBody);
    const second = await paymentService.handleMoMoIPN(validBody);
    expect(first.message).toBe('OK');
    expect(second.message).toBe('OK');
    expect(orderRepo.atomicMarkPaid).toHaveBeenCalledTimes(2);
  });

  it('(c) formatVnPayDate always formats in GMT+7 (Asia/Ho_Chi_Minh)', () => {
    // 2026-12-06T23:30:00Z = 2026-12-07 06:30:00 GMT+7
    const utcDate = new Date('2026-12-06T23:30:00.000Z');
    expect(formatVnPayDate(utcDate)).toBe('20261207063000');
  });

  it('(d) VNPay Return URL ignores extra non-vnp_ query params when verifying HMAC', async () => {
    const { paymentUrl } = vnpayGateway.createPayment({
      orderId,
      amount: 1000000,
      orderInfo: 'Test',
      ipAddr: '127.0.0.1',
    });
    const url = new URL(paymentUrl);
    const vnpQuery: Record<string, string> = {
      orderId,
      paymentMethod: 'VNPAY',
      total: '1000000',
      vnp_ResponseCode: '00',
    };
    url.searchParams.forEach((v, k) => {
      vnpQuery[k] = v;
    });

    orderRepo.findById.mockResolvedValue({
      _id: new Types.ObjectId(orderId),
      totalPrice: 1000000,
      isPaid: true,
    } as unknown as Order);

    // Build valid hash for vnpQuery (only vnp_* keys)
    const { vnp_SecureHash: _s, ...withoutHash } = vnpQuery;
    const vnpOnly: Record<string, string> = {};
    Object.keys(withoutHash)
      .filter((k) => k.startsWith('vnp_'))
      .sort()
      .forEach((k) => {
        vnpOnly[k] = withoutHash[k];
      });
    const signData = new URLSearchParams(vnpOnly).toString();
    vnpQuery.vnp_SecureHash = crypto
      .createHmac('sha512', vnpaySecret)
      .update(Buffer.from(signData, 'utf-8'))
      .digest('hex');

    const res = await paymentService.handleVNPayReturn(vnpQuery);
    expect(res.success).toBe(true);
    expect(res.orderId).toBe(orderId);
  });

  it('(e) rejects creating MoMo/VNPay payment for CANCELLED or RETURNED orders (R1)', async () => {
    const userId = new Types.ObjectId();
    orderRepo.findById.mockResolvedValueOnce({
      _id: new Types.ObjectId(orderId),
      user: userId,
      totalPrice: 10000000,
      isPaid: false,
      orderStatus: OrderStatus.CANCELLED,
    } as unknown as Order);

    await expect(paymentService.createMoMoOrder(orderId, userId.toHexString())).rejects.toThrow(
      BadRequestException,
    );

    orderRepo.findById.mockResolvedValueOnce({
      _id: new Types.ObjectId(orderId),
      user: userId,
      totalPrice: 10000000,
      isPaid: false,
      orderStatus: OrderStatus.RETURNED,
    } as unknown as Order);

    await expect(
      paymentService.createVNPayOrder(orderId, userId.toHexString(), '127.0.0.1'),
    ).rejects.toThrow(BadRequestException);
  });
});
