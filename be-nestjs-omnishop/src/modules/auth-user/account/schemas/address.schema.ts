import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';

@Schema()
export class Address {
  @Prop({ type: String, required: true, trim: true })
  province!: string;

  @Prop({ type: String, required: true, trim: true })
  district!: string;

  @Prop({ type: String, required: true, trim: true })
  ward!: string;

  @Prop({ type: String, required: true, trim: true })
  streetAddress!: string;

  @Prop({ type: Boolean, default: false })
  isDefault!: boolean;
}

export const AddressSchema = SchemaFactory.createForClass(Address);
