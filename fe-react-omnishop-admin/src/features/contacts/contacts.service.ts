import { httpClient } from '@/lib/http-client';
import type {
  ContactMutationResponse,
  ContactsListParams,
  ContactsListResponse,
  UpdateContactPayload,
} from './contacts.types';

export const contactsService = {
  getContacts: (params: ContactsListParams) =>
    httpClient.get<ContactsListResponse>('/contacts/all', {
      params: {
        page: params.page ?? 1,
        limit: params.limit ?? 8,
        status: params.status || undefined,
        subject: params.subject || undefined,
      },
    }),

  updateContactStatus: (id: string, payload: UpdateContactPayload) =>
    httpClient.put<ContactMutationResponse>(`/contacts/update/${id}`, payload),

  softDeleteContact: (id: string) =>
    httpClient.patch<ContactMutationResponse>(`/contacts/soft-delete/${id}`),

  deleteContact: (id: string) =>
    httpClient.delete<ContactMutationResponse>(`/contacts/delete/${id}`),
};
