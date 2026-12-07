import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Types } from 'mongoose';
import { Address, AddressSchema } from './address.schema';

export enum AccountRole {
  USER = 'user',
  ADMIN = 'admin',
  BRANCH_MANAGER = 'branch_manager',
  STAFF = 'staff',
}

export enum MembershipLevel {
  STANDARD = 'Tiêu chuẩn',
  SILVER = 'Bạc',
  GOLD = 'Vàng',
  DIAMOND = 'Kim cương',
}

@Schema({
  collection: 'accounts',
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true },
})
export class Account {
  _id!: Types.ObjectId;

  @Prop({ type: String, required: [true, 'Vui lòng nhập tên'], trim: true })
  name!: string;

  @Prop({
    type: String,
    required: [true, 'Vui lòng nhập email'],
    unique: true,
    lowercase: true,
    trim: true,
  })
  email!: string;

  @Prop({
    type: String,
    required: [true, 'Vui lòng nhập mật khẩu'],
    minlength: 6,
    select: false,
  })
  password!: string;

  @Prop({ type: String, default: '' })
  avatar!: string;

  @Prop({ type: String, unique: true, sparse: true, trim: true })
  phone?: string;

  @Prop({ type: String, unique: true, sparse: true })
  googleId?: string;

  @Prop({ type: [AddressSchema], default: [] })
  address!: Address[];

  @Prop({
    type: String,
    enum: Object.values(AccountRole),
    default: AccountRole.USER,
  })
  role!: AccountRole;

  @Prop({ type: Types.ObjectId, ref: 'Branch', default: null })
  assignedBranch?: Types.ObjectId | null;

  @Prop({
    type: String,
    enum: Object.values(MembershipLevel),
    default: MembershipLevel.STANDARD,
  })
  membershipLevel!: MembershipLevel;

  @Prop({ type: Boolean, default: false })
  isVerified!: boolean;

  @Prop({ type: String, default: null, select: false })
  otpCode!: string | null;

  @Prop({ type: Date, default: null })
  otpExpires!: Date | null;

  @Prop({ type: Boolean, default: false })
  isDeleted!: boolean;

  @Prop({ type: Date, default: null })
  deletedAt!: Date | null;

  createdAt?: Date;
  updatedAt?: Date;
}

export const AccountSchema = SchemaFactory.createForClass(Account);

AccountSchema.virtual('orderHistory', {
  ref: 'Order',
  localField: '_id',
  foreignField: 'user',
});

// Tự động xóa vĩnh viễn tài khoản sau 60 ngày kể từ lúc xóa mềm
AccountSchema.index({ deletedAt: 1 }, { expireAfterSeconds: 5184000 });
