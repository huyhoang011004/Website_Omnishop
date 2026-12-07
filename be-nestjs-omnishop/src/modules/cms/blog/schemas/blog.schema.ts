import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Types } from 'mongoose';

export enum BlogCategory {
  TECH = 'Công nghệ',
  REVIEW = 'Đánh giá',
  PROMOTION = 'Khuyến mãi',
  ADVICE = 'Tư vấn',
  NEWS = 'Tin mới',
}

export enum BlogStatus {
  DRAFT = 'Lưu nháp',
  PUBLISHED = 'Đã xuất bản',
}

@Schema({
  collection: 'blogs',
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true },
})
export class Blog {
  _id!: Types.ObjectId;

  @Prop({ type: String, required: true, trim: true })
  title!: string;

  @Prop({ type: String, unique: true, index: true })
  slug!: string;

  @Prop({ type: String, required: true })
  content!: string;

  @Prop({ type: String, required: true, maxlength: 300 })
  summary!: string;

  @Prop({ type: Types.ObjectId, ref: 'Account', required: true })
  author!: Types.ObjectId;

  @Prop({
    type: String,
    required: true,
    enum: Object.values(BlogCategory),
    default: BlogCategory.TECH,
  })
  category!: BlogCategory;

  @Prop({ type: String, required: true })
  featuredImage!: string;

  @Prop({ type: [{ type: Types.ObjectId, ref: 'Product' }], default: [] })
  relatedProducts!: Types.ObjectId[];

  @Prop({
    type: String,
    enum: Object.values(BlogStatus),
    default: BlogStatus.DRAFT,
  })
  status!: BlogStatus;

  @Prop({ type: Number, default: 0 })
  views!: number;

  @Prop({ type: [String], default: [] })
  tags!: string[];

  @Prop({ type: String })
  metaTitle?: string;

  @Prop({ type: String })
  metaDescription?: string;

  @Prop({ type: Boolean, default: true })
  isActive!: boolean;

  createdAt?: Date;
  updatedAt?: Date;
}

export const BlogSchema = SchemaFactory.createForClass(Blog);
