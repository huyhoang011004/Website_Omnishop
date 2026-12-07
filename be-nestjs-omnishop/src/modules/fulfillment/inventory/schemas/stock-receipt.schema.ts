import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';

export type StockReceiptDocument = HydratedDocument<StockReceipt>;

export enum StockReceiptStatus {
  PENDING = 'pending',
  COMPLETED = 'completed',
  CANCELLED = 'cancelled',
}

@Schema({ timestamps: true })
export class StockReceipt {
  _id!: Types.ObjectId;

  @Prop({ type: String, unique: true, required: true })
  receiptNumber!: string;

  @Prop({ type: Types.ObjectId, ref: 'Product', required: true, index: true })
  product!: Types.ObjectId;

  @Prop({ type: Number, required: true, min: 0 })
  variantIndex!: number;

  @Prop({ type: Types.ObjectId, ref: 'Branch', required: true, index: true })
  branch!: Types.ObjectId;

  @Prop({ type: Number, required: true, min: 1 })
  quantity!: number;

  @Prop({ type: String, default: '' })
  notes!: string;

  @Prop({ type: Types.ObjectId, ref: 'Account' })
  createdBy?: Types.ObjectId;

  @Prop({ type: Date, default: Date.now })
  receiptDate!: Date;

  @Prop({
    type: String,
    enum: Object.values(StockReceiptStatus),
    default: StockReceiptStatus.COMPLETED,
  })
  status!: StockReceiptStatus;

  createdAt?: Date;
  updatedAt?: Date;
}

export const StockReceiptSchema = SchemaFactory.createForClass(StockReceipt);
