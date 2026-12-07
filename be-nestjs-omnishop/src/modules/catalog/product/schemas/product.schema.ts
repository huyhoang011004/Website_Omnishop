import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';

export type ProductDocument = HydratedDocument<Product>;

export enum ProductCondition {
  NEW = 'Mới',
  LIKE_NEW = 'LikeNew',
  USED = 'Cũ',
}

@Schema({ _id: true })
export class ProductImage {
  _id?: Types.ObjectId;

  @Prop({ type: String, required: true })
  url!: string;

  @Prop({ type: Boolean, default: false })
  isUploaded!: boolean;

  @Prop({ type: Boolean, default: false })
  isThumbnail!: boolean;

  @Prop({ type: String, default: '' })
  alt!: string;
}

export const ProductImageSchema = SchemaFactory.createForClass(ProductImage);

@Schema({ _id: false })
export class ProductSpec {
  @Prop({ type: String, required: true, trim: true })
  label!: string;

  @Prop({ type: String, required: true, trim: true })
  value!: string;
}

export const ProductSpecSchema = SchemaFactory.createForClass(ProductSpec);

@Schema({ _id: true })
export class ProductVariant {
  _id?: Types.ObjectId;

  @Prop({ type: String, default: null })
  variantImage?: string | null;

  @Prop({ type: String })
  color?: string;

  @Prop({ type: String })
  ram?: string;

  @Prop({ type: String })
  rom?: string;

  @Prop({ type: Object, default: {} })
  attributes?: Record<string, string>;

  @Prop({ type: Number, required: true })
  price!: number;

  @Prop({ type: Number })
  salePrice?: number;

  @Prop({ type: Number, default: 0 })
  importPrice!: number;

  @Prop({ type: String, required: true, unique: true })
  sku!: string;
}

export const ProductVariantSchema = SchemaFactory.createForClass(ProductVariant);

@Schema({
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true },
})
export class Product {
  _id!: Types.ObjectId;

  @Prop({ type: String, required: true, trim: true, index: true })
  name!: string;

  @Prop({ type: [ProductImageSchema], default: [] })
  images!: ProductImage[];

  @Prop({ type: String, default: null })
  video?: string | null;

  @Prop({ type: Types.ObjectId, ref: 'Category', required: true, index: true })
  category!: Types.ObjectId;

  @Prop({ type: String, required: true, index: true })
  brand!: string;

  @Prop({ type: String })
  description?: string;

  @Prop({ type: String, enum: Object.values(ProductCondition), default: ProductCondition.NEW })
  condition!: ProductCondition;

  @Prop({ type: String, default: '12 tháng' })
  warrantyPeriod!: string;

  @Prop({ type: Number, default: 0 })
  ratingsAverage!: number;

  @Prop({ type: Number, default: 0 })
  ratingsCount!: number;

  @Prop({ type: Number, default: 1 })
  discountDMember!: number;

  @Prop({ type: Number, default: 0 })
  tradeInBonus!: number;

  @Prop({ type: String, unique: true, index: true })
  slug!: string;

  @Prop({ type: [ProductVariantSchema], default: [] })
  variants!: ProductVariant[];

  @Prop({ type: [ProductSpecSchema], default: [] })
  specs?: ProductSpec[];

  @Prop({ type: Boolean, default: true, index: true })
  isActive!: boolean;

  @Prop({ type: Boolean, default: false })
  isUsed?: boolean;

  inventories?: Array<{
    _id?: Types.ObjectId;
    product?: Types.ObjectId;
    sku: string;
    branch: Types.ObjectId | { _id: Types.ObjectId };
    stock: number;
    lowStockThreshold?: number;
  }>;

  createdAt?: Date;
  updatedAt?: Date;
}

export const ProductSchema = SchemaFactory.createForClass(Product);

ProductSchema.virtual('inventories', {
  ref: 'Inventory',
  localField: '_id',
  foreignField: 'product',
});
