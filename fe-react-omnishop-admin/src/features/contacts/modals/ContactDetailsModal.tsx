import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Button } from '@/components/ui/button';
import { formatVnDateTime } from '@/lib/vn-date';
import {
  CONTACT_STATUSES,
  updateContactSchema,
  type UpdateContactFormValues,
} from '../contacts.schema';
import type { Contact, UpdateContactPayload, User } from '../contacts.types';

interface ContactDetailsModalProps {
  isOpen: boolean;
  selectedContact: Contact | null;
  currentUser: User | null;
  onClose: () => void;
  onSubmit: (id: string, payload: UpdateContactPayload) => void;
  onCancelContact: (id: string) => void;
  onDeleteContact: () => void;
  updateContactStatusPending: boolean;
  cancelContactPending?: boolean;
}

function formatProcessor(processedBy: Contact['processedBy']): string {
  if (processedBy && typeof processedBy === 'object' && 'name' in processedBy) {
    const roleLabel = processedBy.role === 'admin' ? 'Quản trị' : 'Staff';
    return `${processedBy.name} (${roleLabel})`;
  }
  return 'Đang chờ nhận xử lý';
}

export function ContactDetailsModal({
  isOpen,
  selectedContact,
  currentUser,
  onClose,
  onSubmit,
  onCancelContact,
  onDeleteContact,
  updateContactStatusPending,
  cancelContactPending = false,
}: ContactDetailsModalProps) {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<UpdateContactFormValues>({
    resolver: zodResolver(updateContactSchema),
  });

  useEffect(() => {
    if (isOpen && selectedContact) {
      reset({
        status: selectedContact.status,
        notes: selectedContact.notes || '',
      });
    }
  }, [isOpen, selectedContact, reset]);

  if (!isOpen || !selectedContact) return null;

  const isAdmin = currentUser?.role === 'admin';

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/40 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-200">
      <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-xl w-full shadow-2xl border border-slate-100 dark:border-slate-800 overflow-hidden flex flex-col max-h-[90vh] animate-in zoom-in-95 duration-200">
        <div className="p-6 border-b border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 flex items-center justify-between">
          <div>
            <h3 className="font-extrabold text-slate-900 dark:text-white text-base">
              Phiếu yêu cầu khách hàng
            </h3>
            <span className="text-[10px] text-slate-400 block font-mono mt-0.5">
              {selectedContact._id}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 bg-transparent border-none cursor-pointer p-1"
          >
            ✕
          </button>
        </div>

        <form
          onSubmit={handleSubmit((values) =>
            onSubmit(selectedContact._id, {
              status: values.status,
              notes: values.notes,
            }),
          )}
          className="p-6 space-y-5 overflow-y-auto flex-1 text-sm text-slate-700 dark:text-slate-300"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-slate-50 dark:bg-slate-950/40 p-4 rounded-xl border border-slate-100 dark:border-slate-800">
            <div className="space-y-1">
              <span className="text-[9px] font-bold text-slate-400 block uppercase">
                Họ tên khách hàng
              </span>
              <p className="font-bold text-slate-900 dark:text-white">
                {selectedContact.fullName}
              </p>
              <span className="text-[9px] font-bold text-slate-400 block uppercase pt-2">
                Số điện thoại / Email
              </span>
              <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                {selectedContact.phone} / {selectedContact.email}
              </p>
            </div>
            <div className="space-y-1">
              <span className="text-[9px] font-bold text-slate-400 block uppercase">
                Chủ đề liên hệ
              </span>
              <p className="text-xs font-bold text-didongviet-red uppercase">
                {selectedContact.subject}
              </p>
              <span className="text-[9px] font-bold text-slate-400 block uppercase pt-2">
                Thời gian tiếp nhận
              </span>
              <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                {formatVnDateTime(selectedContact.createdAt)}
              </p>
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-500 uppercase block">
              Nội dung tin nhắn khiếu nại/Tư vấn
            </label>
            <div className="bg-slate-50 dark:bg-slate-950/20 p-4 rounded-xl border border-slate-200 dark:border-slate-800 leading-relaxed text-xs sm:text-sm text-slate-800 dark:text-slate-200 font-medium whitespace-pre-wrap">
              {selectedContact.message}
            </div>
          </div>

          <div className="space-y-3.5 bg-purple-50/20 dark:bg-purple-950/10 p-4 rounded-xl border border-purple-100 dark:border-purple-950/50">
            <span className="text-xs font-bold text-purple-700 dark:text-purple-400 block">
              Nghiệp vụ nội bộ CSKH
            </span>

            <div className="grid grid-cols-2 gap-4 items-center">
              <div className="space-y-1.5">
                <span className="text-[10px] font-bold text-slate-400 block uppercase">
                  Trạng thái xử lý
                </span>
                <select
                  className="w-full py-2 px-2.5 border border-slate-200 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-900 text-xs outline-none font-semibold"
                  {...register('status')}
                >
                  {CONTACT_STATUSES.map((status) => (
                    <option key={status} value={status}>
                      {status}
                    </option>
                  ))}
                </select>
                {errors.status && (
                  <p className="text-xs text-red-500">{errors.status.message}</p>
                )}
              </div>
              <div className="space-y-1.5">
                <span className="text-[10px] font-bold text-slate-400 block uppercase">
                  Người chịu trách nhiệm
                </span>
                <p className="text-xs font-bold text-purple-600 pt-1">
                  {formatProcessor(selectedContact.processedBy)}
                </p>
              </div>
            </div>

            <div className="space-y-1.5">
              <span className="text-[10px] font-bold text-slate-400 block uppercase">
                Ghi chú tiến trình xử lý (Notes)
              </span>
              <textarea
                placeholder="Đã gọi điện lúc 10h tư vấn hỗ trợ đổi trả máy cho khách..."
                rows={3}
                className="w-full p-2.5 border border-slate-200 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-900 text-xs focus:border-didongviet-red outline-none"
                {...register('notes')}
              />
            </div>
          </div>

          <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex flex-wrap gap-3 justify-between items-center">
            <div className="flex gap-2">
              <Button
                type="button"
                disabled={cancelContactPending}
                onClick={() => onCancelContact(selectedContact._id)}
                variant="outline"
                className="border-amber-300 text-amber-600 hover:bg-amber-50 rounded-xl cursor-pointer text-xs font-semibold py-5"
              >
                {cancelContactPending ? 'Đang hủy...' : 'Hủy phiếu'}
              </Button>
              {isAdmin && (
                <Button
                  type="button"
                  onClick={onDeleteContact}
                  variant="outline"
                  className="border-red-200 text-red-500 hover:bg-red-50 rounded-xl cursor-pointer text-xs font-semibold py-5"
                >
                  Xóa phiếu
                </Button>
              )}
            </div>

            <div className="flex gap-2.5">
              <Button
                type="button"
                variant="outline"
                onClick={onClose}
                className="rounded-xl border-slate-200 cursor-pointer py-5 px-4 font-semibold text-xs"
              >
                Thoát
              </Button>
              <Button
                type="submit"
                disabled={updateContactStatusPending}
                className="bg-didongviet-red hover:bg-didongviet-dark-red text-white rounded-xl cursor-pointer border-none py-5 px-4 font-semibold text-xs shadow-md"
              >
                {updateContactStatusPending
                  ? 'Đang cập nhật...'
                  : 'Cập nhật phiếu'}
              </Button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
