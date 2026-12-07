import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';

export type InventoryDocument = HydratedDocument<Inventory>;

@Schema({ timestamps: true })
export class Inventory {
  _id!: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'Product', required: true, index: true })
  product!: Types.ObjectId;

  @Prop({ type: String, required: true, index: true })
  sku!: string;

  @Prop({ type: Types.ObjectId, ref: 'Branch', required: true, index: true })
  branch!: Types.ObjectId;

  @Prop({ type: Number, required: true, default: 0, min: 0 })
  stock!: number;

  @Prop({ type: Number, default: 5, min: 0 })
  lowStockThreshold!: number;

  createdAt?: Date;
  updatedAt?: Date;
}

export const InventorySchema = SchemaFactory.createForClass(Inventory);
InventorySchema.index({ sku: 1, branch: 1 }, { unique: true });
