import { IsMongoId } from 'class-validator';

export class CreatePaymentDto {
  @IsMongoId({ message: 'orderId không hợp lệ' })
  orderId!: string;
}

export interface MoMoIpnPayload {
  partnerCode?: string;
  orderId: string;
  requestId?: string;
  amount: number | string;
  orderInfo?: string;
  orderType?: string;
  transId?: string | number;
  resultCode: number | string;
  message?: string;
  payType?: string;
  responseTime?: number | string;
  extraData?: string;
  signature: string;
}
