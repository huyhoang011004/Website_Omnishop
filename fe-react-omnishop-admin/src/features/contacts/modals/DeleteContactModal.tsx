import { ShieldAlert } from 'lucide-react';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import type { Contact } from '../contacts.types';

interface DeleteContactModalProps {
  isOpen: boolean;
  selectedContact: Contact | null;
  onClose: () => void;
  onConfirm: () => void;
  deletePending?: boolean;
}

export function DeleteContactModal({
  isOpen,
  selectedContact,
  onClose,
  onConfirm,
  deletePending = false,
}: DeleteContactModalProps) {
  if (!selectedContact) return null;

  return (
    <AlertDialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <AlertDialogContent className="max-w-sm rounded-2xl p-6 text-center">
        <AlertDialogHeader className="items-center text-center">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-red-50 dark:bg-red-950/30 text-red-500 mb-2 border border-red-200 dark:border-red-900/50">
            <ShieldAlert size={24} />
          </div>
          <AlertDialogTitle className="font-extrabold text-base text-red-600">
            Xóa phiếu liên hệ?
          </AlertDialogTitle>
          <AlertDialogDescription className="text-xs leading-relaxed">
            Cảnh báo: Hành động này sẽ xóa vĩnh viễn phiếu yêu cầu của khách
            hàng{' '}
            <strong className="text-slate-700 dark:text-slate-200">
              {selectedContact.fullName}
            </strong>{' '}
            khỏi cơ sở dữ liệu. Thao tác không thể thu hồi.
          </AlertDialogDescription>
        </AlertDialogHeader>

        <AlertDialogFooter className="flex-col sm:flex-col gap-2 mt-4">
          <AlertDialogAction
            onClick={onConfirm}
            disabled={deletePending}
            className="w-full bg-didongviet-red hover:bg-didongviet-dark-red text-white rounded-xl cursor-pointer py-5 font-semibold shadow-md"
          >
            {deletePending ? 'Đang xóa...' : 'Xóa ngay'}
          </AlertDialogAction>
          <AlertDialogCancel
            onClick={onClose}
            className="w-full rounded-xl cursor-pointer py-5 font-semibold"
          >
            Hủy bỏ
          </AlertDialogCancel>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
