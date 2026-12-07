import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';

export type OrderDocument = HydratedDocument<Order>;

export enum OrderStatus {
  PENDING = 'Chờ xác nhận',
  PICKUP = 'Chờ lấy hàng',
  SHIPPING = 'Đang giao',
  DELIVERED = 'Đã giao',
  CANCELLED = 'Đã hủy',
  RETURNED = 'Trả hàng/Hoàn tiền',
}

export enum PaymentMethod {
  COD = 'COD',
  MOMO = 'MOMO',
  VNPAY = 'VNPAY',
  INSTALLMENT = 'Trả góp 0%',
}

export enum ReturnStatus {
  NONE = 'none',
  PENDING = 'pending',
  APPROVED = 'approved',
  REJECTED = 'rejected',
}

@Schema({ _id: false })
export class OrderItem {
  @Prop({ type: [String], default: [] })
  imei?: string[];

  @Prop({ type: [String], default: [] })
  serialNumbers?: string[];

  @Prop({ type: String, required: true })
  name!: string;

  @Prop({ type: Number, required: true, min: 1 })
  qty!: number;

  @Prop({ type: String, required: true })
  image!: string;

  @Prop({ type: Number, required: true, min: 0 })
  price!: number;

  @Prop({ type: Number, default: 0, min: 0 })
  importPrice!: number;

  @Prop({ type: Types.ObjectId, ref: 'Product', required: true })
  product!: Types.ObjectId;

  @Prop({ type: Types.ObjectId, required: false })
  variantId?: Types.ObjectId | null;

  @Prop({ type: String, default: '' })
  selectedColor?: string;

  @Prop({ type: String, default: '' })
  selectedStorage?: string;

  @Prop({ type: Object, default: {} })
  selectedAttributes?: Record<string, string>;

  @Prop({ type: String, default: '' })
  sku?: string;
}

export const OrderItemSchema = SchemaFactory.createForClass(OrderItem);

@Schema({ _id: false })
export class OrderShippingAddress {
  @Prop({ type: String, required: true })
  fullName!: string;

  @Prop({ type: String, required: true })
  phone!: string;

  @Prop({ type: String, required: true })
  province!: string;

  @Prop({ type: String, required: true })
  district!: string;

  @Prop({ type: String, required: true })
  ward!: string;

  @Prop({ type: String, required: true })
  streetAddress!: string;
}

export const OrderShippingAddressSchema = SchemaFactory.createForClass(OrderShippingAddress);

@Schema({ _id: false })
export class DeliveryBranchInfo {
  @Prop({ type: String })
  name?: string;

  @Prop({ type: String })
  address?: string;

  @Prop({ type: String })
  phone?: string;
}

export const DeliveryBranchInfoSchema = SchemaFactory.createForClass(DeliveryBranchInfo);

@Schema({ _id: false })
export class PaymentResult {
  @Prop({ type: String })
  id?: string;

  @Prop({ type: String })
  status?: string;

  @Prop({ type: String })
  update_time?: string;

  @Prop({ type: String })
  email_address?: string;
}

export const PaymentResultSchema = SchemaFactory.createForClass(PaymentResult);

@Schema({
  collection: 'orders',
  timestamps: true,
})
export class Order {
  _id!: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'Account', required: true })
  user!: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'Branch', required: true })
  branch!: Types.ObjectId;

  @Prop({ type: [OrderItemSchema], default: [] })
  orderItems!: OrderItem[];

  @Prop({ type: DeliveryBranchInfoSchema })
  deliveryBranch?: DeliveryBranchInfo;

  @Prop({ type: OrderShippingAddressSchema, required: true })
  shippingAddress!: OrderShippingAddress;

  @Prop({
    type: String,
    required: true,
    enum: Object.values(PaymentMethod),
  })
  paymentMethod!: PaymentMethod;

  @Prop({ type: PaymentResultSchema })
  paymentResult?: PaymentResult;

  @Prop({ type: Number, required: true, default: 0 })
  itemsPrice!: number;

  @Prop({ type: Number, default: 0 })
  discountDMember!: number;

  @Prop({ type: Number, default: 0 })
  tradeInBonus!: number;

  @Prop({ type: String, default: null })
  appliedVoucher!: string | null;

  @Prop({ type: Number, default: 0 })
  discountVoucher!: number;

  @Prop({ type: Number, required: true, default: 0 })
  shippingPrice!: number;

  @Prop({ type: Number, required: true, default: 0 })
  totalPrice!: number;

  @Prop({ type: Boolean, required: true, default: false })
  isPaid!: boolean;

  @Prop({ type: Date })
  paidAt?: Date;

  @Prop({ type: Boolean, required: true, default: false })
  isDelivered!: boolean;

  @Prop({ type: Date })
  deliveredAt?: Date;

  @Prop({
    type: String,
    required: true,
    default: OrderStatus.PENDING,
    enum: Object.values(OrderStatus),
  })
  orderStatus!: OrderStatus;

  @Prop({ type: String, default: '' })
  returnReason!: string;

  @Prop({ type: [String], default: [] })
  returnImages!: string[];

  @Prop({ type: [String], default: [] })
  returnVideos!: string[];

  @Prop({ type: String, default: '' })
  returnCode!: string;

  @Prop({
    type: String,
    default: ReturnStatus.NONE,
    enum: Object.values(ReturnStatus),
  })
  returnStatus!: ReturnStatus;

  @Prop({ type: Boolean, default: false })
  isReceived!: boolean;

  @Prop({ type: Date })
  receivedAt?: Date;

  @Prop({ type: String, default: null })
  ghnOrderCode!: string | null;

  @Prop({ type: String, default: null })
  ghnOrderId!: string | null;

  @Prop({ type: String, default: '' })
  ghnExpectedDeliveryTime!: string;

  createdAt?: Date;
  updatedAt?: Date;
}

export const OrderSchema = SchemaFactory.createForClass(Order);

OrderSchema.index({ user: 1, createdAt: -1 });
OrderSchema.index({ orderStatus: 1, deliveredAt: -1 });
OrderSchema.index({ branch: 1, createdAt: -1 });
OrderSchema.index({ 'shippingAddress.phone': 1 });
