import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { extractErrorMessage } from '@/lib/error-handler';
import { studentVerificationsService } from '../student-verifications.service';
import {
  extractStudentProfileId,
  extractStudentUser,
  type StudentProfile,
  type VerifyStudentPayload,
} from '../student-verifications.types';

const STUDENT_VERIFICATIONS_QUERY_KEY = 'admin-student-verifications';

export function useStudentVerifications() {
  const queryClient = useQueryClient();

  const [searchQuery, setSearchQuery] = useState('');
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [selectedProfile, setSelectedProfile] = useState<StudentProfile | null>(
    null,
  );

  const { data, isLoading: loading } = useQuery({
    queryKey: [STUDENT_VERIFICATIONS_QUERY_KEY],
    queryFn: () => studentVerificationsService.getPendingProfiles(),
  });

  const pendingProfiles = useMemo(() => data?.data ?? [], [data?.data]);

  const filteredProfiles = useMemo(() => {
    const query = searchQuery.toLowerCase().trim();
    if (!query) return pendingProfiles;

    return pendingProfiles.filter((profile) => {
      const user = extractStudentUser(profile);
      return (
        user.name.toLowerCase().includes(query) ||
        user.email.toLowerCase().includes(query) ||
        user.phone.toLowerCase().includes(query) ||
        (profile.schoolName || '').toLowerCase().includes(query) ||
        (profile.studentIdCard || '').toLowerCase().includes(query)
      );
    });
  }, [pendingProfiles, searchQuery]);

  const verifyMutation = useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: string;
      payload: VerifyStudentPayload;
    }) => studentVerificationsService.verifyStudentProfile(id, payload),
    onSuccess: (res) => {
      const suffix = res.instruction ? ` (${res.instruction})` : '';
      toast.success(
        (res.message || 'Đã xử lý hồ sơ HSSV thành công!') + suffix,
      );
      setShowDetailsModal(false);
      void queryClient.invalidateQueries({
        queryKey: [STUDENT_VERIFICATIONS_QUERY_KEY],
      });
    },
    onError: (err) => {
      toast.error(
        extractErrorMessage(err, 'Xử lý duyệt thẻ sinh viên thất bại.'),
      );
    },
  });

  const handleVerifySubmit = (payload: VerifyStudentPayload) => {
    if (!selectedProfile) return;
    verifyMutation.mutate({
      id: extractStudentProfileId(selectedProfile),
      payload,
    });
  };

  return {
    pendingProfiles,
    filteredProfiles,
    searchQuery,
    setSearchQuery,
    loading,
    showDetailsModal,
    setShowDetailsModal,
    selectedProfile,
    setSelectedProfile,
    verifyPending: verifyMutation.isPending,
    handleVerifySubmit,
  };
}
