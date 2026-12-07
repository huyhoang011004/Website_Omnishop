import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { extractErrorMessage } from '@/lib/error-handler';
import { useAdminAuthStore } from '@/features/auth/auth.store';
import { contactsService } from '../contacts.service';
import type { Contact, UpdateContactPayload } from '../contacts.types';

const CONTACTS_QUERY_KEY = 'admin-contacts';

export function useContacts() {
  const queryClient = useQueryClient();
  const currentUser = useAdminAuthStore((state) => state.user);

  const [contactsPage, setContactsPage] = useState(1);
  const [contactsStatusFilter, setContactsStatusFilterState] = useState('all');
  const [contactSearch, setContactSearchState] = useState('');

  const [showContactDetailsModal, setShowContactDetailsModal] = useState(false);
  const [showDeleteContactModal, setShowDeleteContactModal] = useState(false);
  const [selectedContact, setSelectedContact] = useState<Contact | null>(null);

  const setContactsStatusFilter = (status: string) => {
    setContactsStatusFilterState(status);
    setContactsPage(1);
  };

  const setContactSearch = (search: string) => {
    setContactSearchState(search);
    setContactsPage(1);
  };

  const statusParam =
    contactsStatusFilter === 'all' ? undefined : contactsStatusFilter;

  const { data, isLoading: contactLoading } = useQuery({
    queryKey: [
      CONTACTS_QUERY_KEY,
      { page: contactsPage, status: statusParam, subject: contactSearch },
    ],
    queryFn: () =>
      contactsService.getContacts({
        status: statusParam,
        subject: contactSearch || undefined,
        page: contactsPage,
        limit: 8,
      }),
  });

  const invalidateContacts = () =>
    queryClient.invalidateQueries({ queryKey: [CONTACTS_QUERY_KEY] });

  const updateMutation = useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: string;
      payload: UpdateContactPayload;
    }) => contactsService.updateContactStatus(id, payload),
    onSuccess: (res) => {
      toast.success(res.message || 'Đã cập nhật trạng thái liên hệ thành công!');
      setShowContactDetailsModal(false);
      void invalidateContacts();
    },
    onError: (err) => {
      toast.error(extractErrorMessage(err, 'Cập nhật liên hệ thất bại.'));
    },
  });

  const softDeleteMutation = useMutation({
    mutationFn: (id: string) => contactsService.softDeleteContact(id),
    onSuccess: (res) => {
      toast.success(res.message || 'Đã hủy phiếu liên hệ thành công!');
      setShowContactDetailsModal(false);
      void invalidateContacts();
    },
    onError: (err) => {
      toast.error(extractErrorMessage(err, 'Hủy phiếu liên hệ thất bại.'));
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => contactsService.deleteContact(id),
    onSuccess: (res) => {
      toast.success(res.message || 'Đã xóa vĩnh viễn liên hệ thành công!');
      setShowDeleteContactModal(false);
      setShowContactDetailsModal(false);
      void invalidateContacts();
    },
    onError: (err) => {
      toast.error(extractErrorMessage(err, 'Xóa phiếu liên hệ thất bại.'));
    },
  });

  return {
    currentUser,
    contactsData: data?.data ?? [],
    contactsPage: data?.pagination?.currentPage ?? contactsPage,
    setContactsPage,
    contactsTotalPages: data?.pagination?.totalPages ?? 1,
    contactsTotalCount: data?.pagination?.totalItems ?? 0,
    contactsStatusFilter,
    setContactsStatusFilter,
    contactSearch,
    setContactSearch,
    contactLoading,
    showContactDetailsModal,
    setShowContactDetailsModal,
    showDeleteContactModal,
    setShowDeleteContactModal,
    selectedContact,
    setSelectedContact,
    updateContactStatusPending: updateMutation.isPending,
    cancelContactPending: softDeleteMutation.isPending,
    deleteContactPending: deleteMutation.isPending,
    updateContactStatus: updateMutation.mutate,
    cancelContact: softDeleteMutation.mutate,
    confirmDeleteContact: () => {
      if (selectedContact) {
        deleteMutation.mutate(selectedContact._id);
      }
    },
  };
}
