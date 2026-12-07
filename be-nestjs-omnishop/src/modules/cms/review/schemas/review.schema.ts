import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Types } from 'mongoose';

@Schema({
  collection: 'reviews',
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true },
})
export class Review {
  _id!: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'Product', required: true, index: true })
  product!: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'Account', required: true })
  user!: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'Order', required: false, index: true })
  order?: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'Review', default: null })
  parentId!: Types.ObjectId | null;

  @Prop({
    type: Number,
    min: 1,
    max: 5,
    required: function (this: Review): boolean {
      return this.parentId === null;
    },
  })
  rating?: number;

  @Prop({ type: String, required: true, trim: true })
  content!: string;

  @Prop({ type: [String], default: [] })
  images!: string[];

  @Prop({ type: String, default: null })
  video!: string | null;

  @Prop({ type: Boolean, default: true })
  isApproved!: boolean;

  createdAt?: Date;
  updatedAt?: Date;
}

export const ReviewSchema = SchemaFactory.createForClass(Review);

ReviewSchema.index(
  { order: 1, product: 1, user: 1, parentId: 1 },
  { unique: true, partialFilterExpression: { parentId: null } },
);
