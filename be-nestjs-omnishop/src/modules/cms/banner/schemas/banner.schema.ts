import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Types } from 'mongoose';

export enum BannerPosition {
  CAROUSEL = 'carousel',
  RIGHT = 'right',
  HORIZONTAL = 'horizontal',
  GRID = 'grid',
  CUSTOMER_GALLERY = 'customer_gallery',
  PARTNER_LOGOS = 'partner_logos',
}

@Schema({
  collection: 'banners',
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true },
})
export class Banner {
  _id!: Types.ObjectId;

  @Prop({ type: String, required: true, trim: true })
  title!: string;

  @Prop({ type: String, required: true })
  imageUrl!: string;

  @Prop({ type: String, default: '/' })
  link!: string;

  @Prop({
    type: String,
    enum: Object.values(BannerPosition),
    required: true,
  })
  position!: BannerPosition;

  @Prop({ type: Boolean, default: true })
  isActive!: boolean;

  @Prop({ type: Number, default: 0 })
  order!: number;

  createdAt?: Date;
  updatedAt?: Date;
}

export const BannerSchema = SchemaFactory.createForClass(Banner);
