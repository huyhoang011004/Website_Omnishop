import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';

export type CategoryDocument = HydratedDocument<Category>;

@Schema({ _id: false })
export class CategoryFaq {
  @Prop({ type: String, required: true, trim: true })
  question!: string;

  @Prop({ type: String, required: true, trim: true })
  answer!: string;
}

export const CategoryFaqSchema = SchemaFactory.createForClass(CategoryFaq);

@Schema({ timestamps: true })
export class Category {
  _id!: Types.ObjectId;

  @Prop({ required: true, unique: true, trim: true })
  name!: string;

  @Prop({ type: String, default: '' })
  description?: string;

  @Prop({ type: Types.ObjectId, ref: 'Category', default: null, index: true })
  parentCategory!: Types.ObjectId | Category | null;

  @Prop({ type: [{ type: Types.ObjectId, ref: 'Category' }], default: [] })
  ancestors!: Types.ObjectId[];

  @Prop({ type: String })
  image?: string;

  @Prop({ type: [String], default: [] })
  brands!: string[];

  @Prop({ type: [String], default: [] })
  variantAttributes!: string[];

  @Prop({ type: [String], default: [] })
  specTemplates!: string[];

  @Prop({ type: String, default: '' })
  iconName?: string;

  @Prop({ type: String, default: '' })
  seoTitle?: string;

  @Prop({ type: String, default: '' })
  seoContent?: string;

  @Prop({ type: [CategoryFaqSchema], default: [] })
  faqs!: CategoryFaq[];

  @Prop({ type: Number, default: 0 })
  displayOrder!: number;

  @Prop({ type: Boolean, default: true })
  isActive!: boolean;

  @Prop({ type: String, unique: true, index: true })
  slug!: string;

  createdAt?: Date;
  updatedAt?: Date;
}

export const CategorySchema = SchemaFactory.createForClass(Category);
