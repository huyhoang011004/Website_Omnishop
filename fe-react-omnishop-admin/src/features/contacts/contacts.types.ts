import type { Contact, ContactStatus, ContactSubject, User } from '@/types';

export type { Contact, ContactStatus, ContactSubject, User };

export interface ContactsListParams {
  status?: string;
  subject?: string;
  page?: number;
  limit?: number;
}

export interface ContactsPagination {
  currentPage?: number;
  totalPages?: number;
  totalItems?: number;
}

export interface ContactsListResponse {
  pagination?: ContactsPagination;
  data: Contact[];
}

export interface UpdateContactPayload {
  status?: string;
  notes?: string;
}

export interface ContactMutationResponse {
  message?: string;
  data?: Contact;
}
