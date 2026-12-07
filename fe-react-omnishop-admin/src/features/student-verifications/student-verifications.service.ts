import { httpClient } from '@/lib/http-client';
import type {
  PendingProfilesResponse,
  VerifyStudentPayload,
  VerifyStudentResponse,
} from './student-verifications.types';

export const studentVerificationsService = {
  getPendingProfiles: () =>
    httpClient.get<PendingProfilesResponse>(
      '/student-profile/management/pending',
    ),

  verifyStudentProfile: (id: string, payload: VerifyStudentPayload) =>
    httpClient.put<VerifyStudentResponse>(
      `/student-profile/management/verify/${id}`,
      payload,
    ),
};
