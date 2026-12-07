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
import type { User } from '@/types';

interface DeleteUserModalProps {
  userToDelete: User | null;
  onClose: () => void;
  onConfirm: () => void;
  pending: boolean;
}

export function DeleteUserModal({
  userToDelete,
  onClose,
  onConfirm,
  pending,
}: DeleteUserModalProps) {
  return (
    <AlertDialog open={Boolean(userToDelete)} onOpenChange={(open) => !open && onClose()}>
      <AlertDialogContent className="max-w-sm rounded-2xl p-6 text-center">
        <AlertDialogHeader className="items-center text-center">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-red-50 text-red-500 mb-2 border border-red-200">
            <ShieldAlert size={24} />
          </div>
          <AlertDialogTitle className="font-extrabold text-base text-red-600">
            Xóa vĩnh viễn tài khoản?
          </AlertDialogTitle>
          <AlertDialogDescription className="text-xs text-slate-500 leading-relaxed">
            <strong>CẢNH BÁO NGUY HIỂM!</strong> Hành động xóa vĩnh viễn tài khoản của{' '}
            <strong>{userToDelete?.name}</strong> sẽ dọn sạch giỏ hàng, hồ sơ và khóa vĩnh viễn
            địa chỉ email này. Đây là thao tác <strong>không thể đảo ngược</strong>.
          </AlertDialogDescription>
        </AlertDialogHeader>

        <AlertDialogFooter className="flex-col sm:flex-col gap-2 mt-4">
          <AlertDialogAction
            onClick={onConfirm}
            disabled={pending}
            className="w-full bg-didongviet-red hover:bg-didongviet-dark-red text-white rounded-xl cursor-pointer border-none py-5 px-4 font-semibold shadow-md"
          >
            {pending ? 'Đang xóa...' : 'Thanh trừng'}
          </AlertDialogAction>
          <AlertDialogCancel
            onClick={onClose}
            className="w-full rounded-xl border-slate-200 cursor-pointer py-5 px-4 font-semibold text-slate-500"
          >
            Hủy bỏ
          </AlertDialogCancel>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
