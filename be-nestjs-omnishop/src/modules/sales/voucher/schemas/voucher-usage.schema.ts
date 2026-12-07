import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Types } from 'mongoose';

@Schema({
  collection: 'voucherusages',
  timestamps: true,
})
export class VoucherUsage {
  _id!: Types.ObjectId;

  @Prop({ type: String, required: true, uppercase: true, trim: true })
  code!: string;

  @Prop({ type: Types.ObjectId, ref: 'Account', required: true })
  userId!: Types.ObjectId;

  @Prop({ type: Number, default: 0, min: 0 })
  count!: number;

  createdAt?: Date;
  updatedAt?: Date;
}

export const VoucherUsageSchema = SchemaFactory.createForClass(VoucherUsage);

VoucherUsageSchema.index({ code: 1, userId: 1 }, { unique: true });
