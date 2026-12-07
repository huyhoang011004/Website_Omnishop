import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Types } from 'mongoose';

export enum HssvVerificationStatus {
  UNVERIFIED = 'Chưa xác thực',
  PENDING = 'Đang chờ',
  VERIFIED = 'Đã xác thực',
  REJECTED = 'Bị từ chối',
}

@Schema({
  collection: 'studentprofiles',
  timestamps: true,
})
export class StudentProfile {
  _id!: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'Account', required: true, unique: true })
  userId!: Types.ObjectId;

  @Prop({ type: String, required: true })
  studentCardImage!: string;

  @Prop({ type: String, required: true, trim: true })
  studentIdCard!: string;

  @Prop({ type: String, required: true, trim: true })
  schoolName!: string;

  @Prop({
    type: String,
    enum: Object.values(HssvVerificationStatus),
    default: HssvVerificationStatus.PENDING,
  })
  isHSSVVerified!: HssvVerificationStatus;

  @Prop({ type: String, default: undefined })
  rejectedReason?: string;

  createdAt?: Date;
  updatedAt?: Date;
}

export const StudentProfileSchema = SchemaFactory.createForClass(StudentProfile);
