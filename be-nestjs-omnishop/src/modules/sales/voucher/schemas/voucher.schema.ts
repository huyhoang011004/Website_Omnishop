import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Types } from 'mongoose';

export enum VoucherDiscountType {
  FIXED = 'fixed',
  PERCENTAGE = 'percentage',
  HSSV_TIERED = 'hssv_tiered',
}

@Schema({ _id: false })
export class HssvTier {
  @Prop({ type: Number, required: true, min: 0 })
  minOrderValue!: number;

  @Prop({ type: Number, required: true, min: 0 })
  discountAmount!: number;
}

export const HssvTierSchema = SchemaFactory.createForClass(HssvTier);

@Schema({
  collection: 'vouchers',
  timestamps: true,
})
export class Voucher {
  _id!: Types.ObjectId;

  @Prop({
    type: String,
    required: [true, 'Mã voucher không được để trống'],
    unique: true,
    uppercase: true,
    trim: true,
  })
  code!: string;

  @Prop({ type: String, trim: true })
  description?: string;

  @Prop({
    type: String,
    enum: Object.values(VoucherDiscountType),
    required: [true, 'Loại giảm giá bắt buộc phải chọn'],
  })
  discountType!: VoucherDiscountType;

  @Prop({ type: Number, min: [0, 'Giá trị giảm không được nhỏ hơn 0'] })
  discountValue?: number;

  @Prop({ type: Number, min: [0, 'Mức giảm tối đa không được nhỏ hơn 0'] })
  maxDiscount?: number;

  @Prop({
    type: Number,
    default: 0,
    min: [0, 'Giá trị đơn hàng tối thiểu không được nhỏ hơn 0'],
  })
  minOrderAmount!: number;

  @Prop({ type: Boolean, default: false })
  isHSSVOnly!: boolean;

  @Prop({ type: [HssvTierSchema], default: [] })
  hssvTiers!: HssvTier[];

  @Prop({ type: Date, required: [true, 'Ngày bắt đầu không được để trống'] })
  startDate!: Date;

  @Prop({ type: Date, required: [true, 'Ngày hết hạn không được để trống'] })
  expiryDate!: Date;

  @Prop({
    type: Number,
    required: true,
    default: 100,
    min: [1, 'Tổng lượt dùng phải tối thiểu là 1'],
  })
  usageLimit!: number;

  @Prop({ type: Number, default: 0, min: 0 })
  usedCount!: number;

  @Prop({
    type: Number,
    default: 1,
    min: [1, 'Lượt dùng tối đa của mỗi user phải tối thiểu là 1'],
  })
  maxUsagePerUser!: number;

  @Prop({ type: Boolean, default: true })
  isActive!: boolean;

  createdAt?: Date;
  updatedAt?: Date;
}

export const VoucherSchema = SchemaFactory.createForClass(Voucher);

VoucherSchema.index({ code: 1, isActive: 1, startDate: 1, expiryDate: 1 });
