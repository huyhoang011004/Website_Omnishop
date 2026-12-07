import { Lock, Unlock } from 'lucide-react';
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

interface LockUserModalProps {
  userToLock: User | null;
  onClose: () => void;
  onConfirm: () => void;
  pending: boolean;
}

export function LockUserModal({
  userToLock,
  onClose,
  onConfirm,
  pending,
}: LockUserModalProps) {
  const isUnlocking = Boolean(userToLock?.isDeleted);

  return (
    <AlertDialog open={Boolean(userToLock)} onOpenChange={(open) => !open && onClose()}>
      <AlertDialogContent className="max-w-sm rounded-2xl p-6 text-center">
        <AlertDialogHeader className="items-center text-center">
          <div
            className={`inline-flex items-center justify-center w-12 h-12 rounded-full mb-2 border ${
              isUnlocking
                ? 'bg-emerald-50 text-emerald-500 border-emerald-200'
                : 'bg-amber-50 text-amber-500 border-amber-200'
            }`}
          >
            {isUnlocking ? <Unlock size={24} /> : <Lock size={24} />}
          </div>
          <AlertDialogTitle
            className={`font-extrabold text-base ${
              isUnlocking ? 'text-emerald-600' : 'text-amber-600'
            }`}
          >
            {isUnlocking ? 'Mở khóa tài khoản?' : 'Tạm khóa tài khoản?'}
          </AlertDialogTitle>
          <AlertDialogDescription className="text-xs text-slate-500 leading-relaxed">
            {isUnlocking ? (
              <>
                Hành động <strong>MỞ KHÓA</strong> tài khoản của{' '}
                <strong>{userToLock?.name}</strong> ({userToLock?.email}) sẽ khôi phục toàn bộ
                quyền truy cập và sử dụng dịch vụ của hệ thống.
              </>
            ) : (
              <>
                Hành động <strong>TẠM KHÓA</strong> tài khoản của{' '}
                <strong>{userToLock?.name}</strong> ({userToLock?.email}) sẽ từ chối quyền đăng
                nhập của người dùng và đưa tài khoản vào hàng chờ xóa sau 60 ngày.
              </>
            )}
          </AlertDialogDescription>
        </AlertDialogHeader>

        <AlertDialogFooter className="flex-col sm:flex-col gap-2 mt-4">
          <AlertDialogAction
            onClick={onConfirm}
            disabled={pending}
            className={`w-full text-white rounded-xl cursor-pointer border-none py-5 px-4 font-semibold shadow-md ${
              isUnlocking
                ? 'bg-emerald-600 hover:bg-emerald-700'
                : 'bg-amber-500 hover:bg-amber-600'
            }`}
          >
            {pending ? 'Đang xử lý...' : isUnlocking ? 'Mở khóa ngay' : 'Tạm khóa ngay'}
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
