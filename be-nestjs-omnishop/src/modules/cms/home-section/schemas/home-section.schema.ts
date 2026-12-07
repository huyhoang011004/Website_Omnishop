import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Types } from 'mongoose';

@Schema({
  collection: 'homesections',
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true },
})
export class HomeSection {
  _id!: Types.ObjectId;

  @Prop({ type: String, required: true, trim: true })
  title!: string;

  @Prop({ type: String, trim: true, default: '' })
  subtitle?: string;

  @Prop({ type: Types.ObjectId, ref: 'Category', default: null })
  category?: Types.ObjectId | null;

  @Prop({ type: [String], default: [] })
  brandFilter!: string[];

  @Prop({ type: String, trim: true, default: '#be1e2d' })
  themeColor!: string;

  @Prop({ type: Number, min: 1, max: 50, default: 10 })
  limit!: number;

  @Prop({ type: Number, default: 0 })
  order!: number;

  @Prop({ type: Boolean, default: true })
  isActive!: boolean;

  createdAt?: Date;
  updatedAt?: Date;
}

export const HomeSectionSchema = SchemaFactory.createForClass(HomeSection);
HomeSectionSchema.index({ order: 1, isActive: 1 });
