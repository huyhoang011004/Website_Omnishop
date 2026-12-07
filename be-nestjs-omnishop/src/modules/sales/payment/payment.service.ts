import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Types } from 'mongoose';
import { OrderRepository } from '../order/repositories/order.repository';
import { Order, OrderStatus } from '../order/schemas/order.schema';
import { MoMoIpnPayload } from './dto/payment.dto';
import { MoMoGatewayService } from './momo-gateway.service';
import { VnPayGatewayService } from './vnpay-gateway.service';

@Injectable()
export class PaymentService {
  constructor(
    private readonly orderRepository: OrderRepository,
    private readonly momoGateway: MoMoGatewayService,
    private readonly vnpayGateway: VnPayGatewayService,
  ) {}

  private async findPayableOrder(orderId: string, userId: string): Promise<Order> {
    const order = await this.orderRepository.findById(orderId);
    if (!order) {
      throw new NotFoundException('Không tìm thấy đơn hàng');
    }
    if (String(order.user) !== userId) {
      throw new ForbiddenException('Đơn hàng không thuộc về bạn');
    }
    if (order.isPaid) {
      throw new BadRequestException('Đơn hàng đã được thanh toán');
    }
    if (order.orderStatus === OrderStatus.CANCELLED || order.orderStatus === OrderStatus.RETURNED) {
      throw new BadRequestException('Không thể thanh toán cho đơn hàng đã hủy hoặc đang trả hàng');
    }
    return order;
  }

  async createMoMoOrder(orderId: string, userId: string) {
    const order = await this.findPayableOrder(orderId, userId);
    const amount = Math.round(order.totalPrice);
    const momoRes = await this.momoGateway.createPayment({
      orderId: String(order._id),
      amount,
      orderInfo: `Thanh toan don hang ${order._id}`,
    });

    if (momoRes.resultCode === 0 && momoRes.payUrl) {
      return {
        payUrl: momoRes.payUrl,
        deeplink: momoRes.deeplink ?? null,
        qrCodeUrl: momoRes.qrCodeUrl ?? null,
      };
    }

    throw new BadRequestException(momoRes.message || 'Không thể tạo thanh toán MoMo');
  }

  async handleMoMoIPN(body: MoMoIpnPayload): Promise<{ message: string }> {
    if (!this.momoGateway.verifyCallback(body)) {
      throw new BadRequestException('Invalid signature');
    }

    if (!Types.ObjectId.isValid(body.orderId)) {
      throw new NotFoundException('Order not found');
    }

    const order = await this.orderRepository.findById(body.orderId);
    if (!order) {
      throw new NotFoundException('Order not found');
    }

    if (Number(body.amount) !== Math.round(order.totalPrice)) {
      throw new BadRequestException('Invalid amount');
    }

    if (String(body.resultCode) === '0') {
      await this.orderRepository.atomicMarkPaid(body.orderId, {
        id: String(body.transId ?? ''),
        status: 'SUCCESS',
        update_time: new Date().toISOString(),
      });
    } else if (!order.isPaid) {
      await this.orderRepository.updateById(body.orderId, {
        $set: {
          paymentResult: {
            id: String(body.transId ?? ''),
            status: 'FAILED',
            update_time: new Date().toISOString(),
          },
        },
      });
    }

    return { message: 'OK' };
  }

  async createVNPayOrder(orderId: string, userId: string, ipAddr: string) {
    const order = await this.findPayableOrder(orderId, userId);
    const amount = Math.round(order.totalPrice);
    return this.vnpayGateway.createPayment({
      orderId: String(order._id),
      amount,
      orderInfo: `Thanh toan don hang ${order._id}`,
      ipAddr,
    });
  }

  async handleVNPayIPN(query: Record<string, unknown>) {
    if (!this.vnpayGateway.verifyCallback(query)) {
      return { RspCode: '97', Message: 'Invalid Checksum' };
    }

    const orderId = String(query.vnp_TxnRef ?? '');
    const responseCode = String(query.vnp_ResponseCode ?? '');
    const transactionNo = String(query.vnp_TransactionNo ?? '');
    const amount = Number(query.vnp_Amount) / 100;

    if (!Types.ObjectId.isValid(orderId)) {
      return { RspCode: '01', Message: 'Order not found' };
    }

    const order = await this.orderRepository.findById(orderId);
    if (!order) {
      return { RspCode: '01', Message: 'Order not found' };
    }
    if (Math.round(order.totalPrice) !== amount) {
      return { RspCode: '04', Message: 'Invalid Amount' };
    }
    if (order.isPaid) {
      return { RspCode: '02', Message: 'Order already confirmed' };
    }

    if (responseCode === '00') {
      await this.orderRepository.atomicMarkPaid(orderId, {
        id: transactionNo,
        status: 'SUCCESS',
        update_time: new Date().toISOString(),
      });
    } else {
      await this.orderRepository.updateById(orderId, {
        $set: {
          paymentResult: {
            id: transactionNo,
            status: 'FAILED',
            update_time: new Date().toISOString(),
          },
        },
      });
    }

    return { RspCode: '00', Message: 'Confirm Success' };
  }

  async handleVNPayReturn(query: Record<string, unknown>) {
    if (!this.vnpayGateway.verifyCallback(query)) {
      throw new BadRequestException('Chữ ký VNPay không hợp lệ');
    }

    const orderId = String(query.vnp_TxnRef ?? '');
    const responseCode = String(query.vnp_ResponseCode ?? '');
    const amount = Number(query.vnp_Amount) / 100;
    const order = Types.ObjectId.isValid(orderId)
      ? await this.orderRepository.findById(orderId)
      : null;

    if (!order || Math.round(order.totalPrice) !== amount) {
      throw new BadRequestException('Thông tin giao dịch VNPay không khớp đơn hàng');
    }

    return {
      success: responseCode === '00',
      orderId,
      responseCode,
      isPaid: order.isPaid,
    };
  }

  async handleMoMoReturn(query: Record<string, unknown>) {
    const orderId = typeof query.orderId === 'string' ? query.orderId : '';
    if (!orderId) {
      throw new BadRequestException('Thiếu orderId');
    }
    if (!this.momoGateway.verifyCallback(query as Partial<MoMoIpnPayload>)) {
      throw new BadRequestException('Chữ ký MoMo không hợp lệ');
    }
    if (!Types.ObjectId.isValid(orderId)) {
      throw new BadRequestException('orderId không hợp lệ');
    }

    const order = await this.orderRepository.findById(orderId);
    if (!order) {
      throw new NotFoundException('Không tìm thấy đơn hàng');
    }
    if (query.amount !== undefined && Number(query.amount) !== Math.round(order.totalPrice)) {
      throw new BadRequestException('Thông tin giao dịch MoMo không khớp đơn hàng');
    }

    return {
      success: String(query.resultCode) === '0',
      orderId,
      resultCode: String(query.resultCode ?? ''),
      message: String(query.message ?? ''),
      isPaid: order.isPaid,
    };
  }
}
