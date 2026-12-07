import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Types } from 'mongoose';

export enum ContactSubject {
  PURCHASE_ADVICE = 'Tư vấn mua hàng',
  SERVICE_COMPLAINT = 'Khiếu nại dịch vụ',
  TECH_SUPPORT = 'Hỗ trợ kỹ thuật',
  PRODUCT_WARRANTY = 'Bảo hành sản phẩm',
  TRADE_IN = 'Thu cũ đổi mới',
  OTHER = 'Khác',
}

export enum ContactStatus {
  PENDING = 'Chưa xử lý',
  IN_PROGRESS = 'Đang xử lý',
  RESOLVED = 'Đã xử lý',
  CANCELLED = 'Đã hủy',
}

@Schema({
  collection: 'contacts',
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true },
})
export class Contact {
  _id!: Types.ObjectId;

  @Prop({ type: String, required: true, trim: true })
  fullName!: string;

  @Prop({ type: String, required: true, trim: true, lowercase: true })
  email!: string;

  @Prop({ type: String, required: true, trim: true })
  phone!: string;

  @Prop({
    type: String,
    required: true,
    enum: Object.values(ContactSubject),
    default: ContactSubject.PURCHASE_ADVICE,
  })
  subject!: ContactSubject;

  @Prop({ type: String, required: true, trim: true })
  message!: string;

  @Prop({
    type: String,
    enum: Object.values(ContactStatus),
    default: ContactStatus.PENDING,
  })
  status!: ContactStatus;

  @Prop({ type: String, default: '' })
  notes!: string;

  @Prop({ type: Types.ObjectId, ref: 'Account', default: null })
  processedBy!: Types.ObjectId | null;

  @Prop({ type: Types.ObjectId, ref: 'Account', default: null })
  user!: Types.ObjectId | null;

  createdAt?: Date;
  updatedAt?: Date;
}

export const ContactSchema = SchemaFactory.createForClass(Contact);

ContactSchema.index({ status: 1, createdAt: -1 });
ContactSchema.index({ phone: 1 });
