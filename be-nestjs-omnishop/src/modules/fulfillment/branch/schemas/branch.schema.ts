import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Types } from 'mongoose';

@Schema({ _id: false })
export class BranchLocation {
  @Prop({ type: String, enum: ['Point'], default: 'Point' })
  type!: 'Point';

  @Prop({ type: [Number], default: undefined })
  coordinates?: number[];
}

export const BranchLocationSchema = SchemaFactory.createForClass(BranchLocation);

@Schema({
  collection: 'branches',
  timestamps: true,
})
export class Branch {
  _id!: Types.ObjectId;

  @Prop({ type: String, required: true, trim: true })
  name!: string;

  @Prop({ type: String, required: true })
  address!: string;

  @Prop({ type: String, required: true })
  phone!: string;

  @Prop({ type: String })
  managerName?: string;

  @Prop({ type: Boolean, default: true })
  isActive!: boolean;

  @Prop({ type: Number, default: 0 })
  ghnDistrictId!: number;

  @Prop({ type: String, default: '' })
  ghnWardCode!: string;

  @Prop({ type: String, default: '' })
  ghnFromName!: string;

  @Prop({ type: String, default: '' })
  ghnFromPhone!: string;

  @Prop({ type: BranchLocationSchema })
  location?: BranchLocation;

  createdAt?: Date;
  updatedAt?: Date;
}

export const BranchSchema = SchemaFactory.createForClass(Branch);

BranchSchema.index({ 'location.coordinates': '2dsphere' });
