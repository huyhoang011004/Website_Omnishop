import type { HSSVStatus, StudentProfile, User } from '@/types';

export type { HSSVStatus, StudentProfile, User };

export interface PendingProfilesResponse {
  data: StudentProfile[];
}

export interface VerifyStudentPayload {
  status: 'Đã xác thực' | 'Bị từ chối';
  studentIdCard?: string;
  schoolName?: string;
  rejectedReason?: string;
}

export interface VerifyStudentResponse {
  message?: string;
  voucherCode?: string | null;
  instruction?: string;
}

export interface ExtractedStudentUser {
  name: string;
  email: string;
  phone: string;
}

function isUserRecord(value: unknown): value is Partial<User> {
  return (
    typeof value === 'object' &&
    value !== null &&
    ('name' in value || 'email' in value || 'phone' in value)
  );
}

export function extractStudentUser(
  profile: StudentProfile,
): ExtractedStudentUser {
  const candidate = isUserRecord(profile.userId)
    ? profile.userId
    : isUserRecord(profile._id)
      ? profile._id
      : null;

  return {
    name: candidate?.name || 'Khách hàng',
    email: candidate?.email || '',
    phone: candidate?.phone || '',
  };
}

export function extractStudentProfileId(profile: StudentProfile): string {
  if (typeof profile._id === 'string') return profile._id;
  if (
    typeof profile._id === 'object' &&
    profile._id !== null &&
    '_id' in profile._id
  ) {
    const nested = (profile._id as { _id?: unknown })._id;
    if (typeof nested === 'string') return nested;
  }
  return String(profile._id);
}
