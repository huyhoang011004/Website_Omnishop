import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';

export type FlashSaleDocument = HydratedDocument<FlashSale>;

@Schema({ _id: false })
export class FlashSaleProductItem {
  @Prop({ type: Types.ObjectId, ref: 'Product', required: true })
  product!: Types.ObjectId | Record<string, unknown>;

  @Prop({ type: Number, required: true, min: 0 })
  flashSalePrice!: number;

  @Prop({ type: Number, required: true, min: 0 })
  flashSaleStock!: number;

  @Prop({ type: Number, default: 0, min: 0 })
  soldCount!: number;

  @Prop({ type: Number, default: 1, min: 1 })
  userLimit!: number;
}

export const FlashSaleProductItemSchema = SchemaFactory.createForClass(FlashSaleProductItem);

@Schema({ timestamps: true })
export class FlashSale {
  _id!: Types.ObjectId;

  @Prop({ type: String, required: true, trim: true })
  name!: string;

  @Prop({ type: Date, required: true, index: true })
  startDate!: Date;

  @Prop({ type: Date, required: true, index: true })
  endDate!: Date;

  @Prop({ type: [Number], required: true })
  timeSlots!: number[];

  @Prop({ type: Number, default: 60, min: 1 })
  duration!: number;

  @Prop({ type: [FlashSaleProductItemSchema], default: [] })
  products!: FlashSaleProductItem[];

  @Prop({ type: Boolean, default: true, index: true })
  isActive!: boolean;

  createdAt?: Date;
  updatedAt?: Date;
}

export const FlashSaleSchema = SchemaFactory.createForClass(FlashSale);
