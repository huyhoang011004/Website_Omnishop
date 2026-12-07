import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Types } from 'mongoose';

export const DEFAULT_STORE_SETTINGS_KEY = 'default';
export const STORE_SETTINGS_READER = 'STORE_SETTINGS_READER';

@Schema({
  collection: 'storesettings',
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true },
})
export class StoreSetting {
  _id!: Types.ObjectId;

  @Prop({ type: String, required: true, unique: true, default: DEFAULT_STORE_SETTINGS_KEY })
  key!: string;

  @Prop({ type: String, required: true, trim: true, default: 'OmniShop' })
  storeName!: string;

  @Prop({ type: String, trim: true, default: 'Nền tảng mua sắm trực tuyến' })
  tagline!: string;

  @Prop({ type: String, trim: true, default: '' })
  logoUrl!: string;

  @Prop({ type: String, trim: true, default: '' })
  faviconUrl!: string;

  @Prop({ type: String, trim: true, default: '#be1e2d' })
  primaryColor!: string;

  @Prop({ type: String, trim: true, default: '1800.6018' })
  hotline!: string;

  @Prop({ type: String, trim: true, default: 'support@omnishop.vn' })
  supportEmail!: string;

  @Prop({ type: String, trim: true, default: '' })
  seoTitle!: string;

  @Prop({ type: String, trim: true, default: '' })
  seoDescription!: string;

  @Prop({ type: Number, min: 0, default: 500000 })
  freeShippingThreshold!: number;

  @Prop({ type: Number, min: 0, default: 30000 })
  defaultShippingFee!: number;

  @Prop({ type: Boolean, default: true })
  multiBranchEnabled!: boolean;

  @Prop({ type: Types.ObjectId, ref: 'Branch', default: null })
  defaultBranchId?: Types.ObjectId | string | null;

  @Prop({ type: Boolean, default: false })
  enableTradeIn!: boolean;

  @Prop({ type: Boolean, default: false })
  enableStudentVerification!: boolean;

  @Prop({ type: Boolean, default: true })
  enableFlashSale!: boolean;

  @Prop({ type: Boolean, default: true })
  enableChatbot!: boolean;

  createdAt?: Date;
  updatedAt?: Date;
}

export const StoreSettingSchema = SchemaFactory.createForClass(StoreSetting);
