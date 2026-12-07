import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { extractErrorMessage } from '@/lib/error-handler';
import type { Branch } from '@/types';
import { branchesService } from '../branches.service';
import type { BranchFilterStatus, BranchPayload } from '../branches.types';

export const BRANCHES_QUERY_KEY = ['admin', 'branches'] as const;

export function useBranches() {
  const queryClient = useQueryClient();

  const [branchSearch, setBranchSearch] = useState('');
  const [branchFilter, setBranchFilter] = useState<BranchFilterStatus>('all');

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [selectedBranch, setSelectedBranch] = useState<Branch | null>(null);
  const [branchToDelete, setBranchToDelete] = useState<Branch | null>(null);

  const branchesQuery = useQuery({
    queryKey: BRANCHES_QUERY_KEY,
    queryFn: () => branchesService.getAll(),
  });

  const branchesData = useMemo(
    () => branchesQuery.data ?? [],
    [branchesQuery.data],
  );

  const filteredBranches = useMemo(() => {
    const search = branchSearch.toLowerCase();
    return branchesData.filter((b) => {
      const matchSearch =
        !search ||
        b.name.toLowerCase().includes(search) ||
        b.address.toLowerCase().includes(search) ||
        b.phone.toLowerCase().includes(search) ||
        Boolean(b.managerName?.toLowerCase().includes(search));

      const matchFilter =
        branchFilter === 'all' ||
        (branchFilter === 'active' && Boolean(b.isActive)) ||
        (branchFilter === 'inactive' && !b.isActive);

      return matchSearch && matchFilter;
    });
  }, [branchesData, branchSearch, branchFilter]);

  const createMutation = useMutation({
    mutationFn: (payload: BranchPayload) => branchesService.create(payload),
    onSuccess: () => {
      toast.success('Tạo chi nhánh thành công!');
      setShowCreateModal(false);
      void queryClient.invalidateQueries({ queryKey: BRANCHES_QUERY_KEY });
    },
    onError: (err: unknown) => {
      toast.error(extractErrorMessage(err, 'Tạo chi nhánh thất bại.'));
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: BranchPayload }) =>
      branchesService.update(id, payload),
    onSuccess: () => {
      toast.success('Cập nhật chi nhánh thành công!');
      setShowEditModal(false);
      setSelectedBranch(null);
      void queryClient.invalidateQueries({ queryKey: BRANCHES_QUERY_KEY });
    },
    onError: (err: unknown) => {
      toast.error(extractErrorMessage(err, 'Cập nhật chi nhánh thất bại.'));
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => branchesService.remove(id),
    onSuccess: (res) => {
      toast.success(res.message || 'Đã xóa chi nhánh thành công!');
      setBranchToDelete(null);
      void queryClient.invalidateQueries({ queryKey: BRANCHES_QUERY_KEY });
    },
    onError: (err: unknown) => {
      toast.error(extractErrorMessage(err, 'Xóa chi nhánh thất bại.'));
    },
  });

  return {
    branchesData,
    filteredBranches,
    branchLoading: branchesQuery.isLoading,
    branchSearch,
    setBranchSearch,
    branchFilter,
    setBranchFilter,
    showCreateModal,
    setShowCreateModal,
    showEditModal,
    setShowEditModal,
    selectedBranch,
    setSelectedBranch,
    branchToDelete,
    setBranchToDelete,
    createPending: createMutation.isPending,
    editPending: updateMutation.isPending,
    deletePending: deleteMutation.isPending,
    handleCreateBranch: (payload: BranchPayload) => createMutation.mutateAsync(payload),
    handleEditBranch: (id: string, payload: BranchPayload) =>
      updateMutation.mutateAsync({ id, payload }),
    confirmDeleteBranch: () => {
      if (branchToDelete) deleteMutation.mutate(branchToDelete._id);
    },
  };
}
