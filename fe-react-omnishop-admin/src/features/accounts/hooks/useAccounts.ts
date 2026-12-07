import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { extractErrorMessage } from '@/lib/error-handler';
import { useAdminAuthStore } from '@/features/auth/auth.store';
import type { User } from '@/types';
import { accountsService } from '../accounts.service';
import type {
  AccountFilterStatus,
  CreateAccountPayload,
  UpdateAccountPayload,
} from '../accounts.types';

export const ACCOUNTS_QUERY_KEY = ['admin', 'accounts'] as const;

export function useAccounts() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const currentUser = useAdminAuthStore((state) => state.user);

  const [usersPage, setUsersPage] = useState(1);
  const [usersFilter, setUsersFilter] = useState<AccountFilterStatus>('all');
  const [usersSearch, setUsersSearch] = useState('');

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [userToLock, setUserToLock] = useState<User | null>(null);
  const [userToDelete, setUserToDelete] = useState<User | null>(null);

  useEffect(() => {
    if (currentUser && currentUser.role === 'staff') {
      navigate('/', { replace: true });
    }
  }, [currentUser, navigate]);

  const usersQuery = useQuery({
    queryKey: [...ACCOUNTS_QUERY_KEY, { status: usersFilter, page: usersPage, search: usersSearch }],
    queryFn: () =>
      accountsService.getUsers({
        status: usersFilter,
        page: usersPage,
        limit: 8,
        search: usersSearch,
      }),
  });

  const createMutation = useMutation({
    mutationFn: (payload: CreateAccountPayload) => accountsService.createUser(payload),
    onSuccess: (res) => {
      toast.success(res.message || 'Đã tạo tài khoản thành công!');
      setShowCreateModal(false);
      void queryClient.invalidateQueries({ queryKey: ACCOUNTS_QUERY_KEY });
    },
    onError: (err: unknown) => {
      toast.error(extractErrorMessage(err, 'Tạo tài khoản thất bại.'));
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: UpdateAccountPayload }) =>
      accountsService.updateUser(id, payload),
    onSuccess: (res) => {
      toast.success(res.message || 'Đã cập nhật tài khoản thành công!');
      setShowEditModal(false);
      setSelectedUser(null);
      void queryClient.invalidateQueries({ queryKey: ACCOUNTS_QUERY_KEY });
    },
    onError: (err: unknown) => {
      toast.error(extractErrorMessage(err, 'Cập nhật tài khoản thất bại.'));
    },
  });

  const lockMutation = useMutation({
    mutationFn: (id: string) => accountsService.softDeleteUser(id),
    onSuccess: (res) => {
      toast.success(res.message || 'Đã cập nhật trạng thái khóa tài khoản!');
      setUserToLock(null);
      void queryClient.invalidateQueries({ queryKey: ACCOUNTS_QUERY_KEY });
    },
    onError: (err: unknown) => {
      toast.error(extractErrorMessage(err, 'Thao tác khóa tài khoản thất bại.'));
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => accountsService.hardDeleteUser(id),
    onSuccess: (res) => {
      toast.success(res.message || 'Đã xóa vĩnh viễn tài khoản thành công!');
      setUserToDelete(null);
      void queryClient.invalidateQueries({ queryKey: ACCOUNTS_QUERY_KEY });
    },
    onError: (err: unknown) => {
      toast.error(extractErrorMessage(err, 'Xóa vĩnh viễn tài khoản thất bại.'));
    },
  });

  return {
    usersData: usersQuery.data?.users ?? [],
    usersPage,
    setUsersPage,
    usersTotalPages: usersQuery.data?.totalPages ?? 1,
    usersTotalCount: usersQuery.data?.totalUsers ?? 0,
    usersFilter,
    setUsersFilter,
    usersSearch,
    setUsersSearch,
    userLoading: usersQuery.isLoading,
    showCreateModal,
    setShowCreateModal,
    createPending: createMutation.isPending,
    handleCreateUser: (payload: CreateAccountPayload) => createMutation.mutateAsync(payload),
    showEditModal,
    setShowEditModal,
    selectedUser,
    setSelectedUser,
    editPending: updateMutation.isPending,
    handleEditUser: (id: string, payload: UpdateAccountPayload) =>
      updateMutation.mutateAsync({ id, payload }),
    userToLock,
    setUserToLock,
    lockPending: lockMutation.isPending,
    confirmLockUser: () => {
      if (userToLock) lockMutation.mutate(userToLock._id);
    },
    userToDelete,
    setUserToDelete,
    deletePending: deleteMutation.isPending,
    confirmDeleteUser: () => {
      if (userToDelete) deleteMutation.mutate(userToDelete._id);
    },
  };
}
