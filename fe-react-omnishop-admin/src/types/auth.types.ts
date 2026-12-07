export interface Address {
  _id?: string;
  province: string;
  district: string;
  ward: string;
  streetAddress: string;
  isDefault?: boolean;
}

export type UserRole = 'user' | 'admin' | 'staff' | 'branch_manager';

export type MembershipLevel = 'Tiêu chuẩn' | 'Bạc' | 'Vàng' | 'Kim cương';

export interface User {
  _id: string;
  id?: string;
  name: string;
  email: string;
  password?: string;
  phone?: string;
  googleId?: string;
  address?: Address | Address[];
  role: UserRole | string;
  assignedBranch?: string | { _id: string; name?: string } | null;
  membershipLevel?: MembershipLevel | string;
  wishlist?: string[];
  orderHistory?: string[];
  isVerified?: boolean;
  otpCode?: string | null;
  otpExpires?: string | Date | null;
  isDeleted?: boolean;
  deletedAt?: string | Date | null;
  createdAt?: string;
  updatedAt?: string;
}
