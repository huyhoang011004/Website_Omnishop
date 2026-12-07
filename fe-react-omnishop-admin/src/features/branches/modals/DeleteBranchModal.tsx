import { AlertTriangle } from 'lucide-react';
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
import type { Branch } from '@/types';

interface DeleteBranchModalProps {
  branchToDelete: Branch | null;
  onClose: () => void;
  onConfirm: () => void;
  pending: boolean;
}

export function DeleteBranchModal({
  branchToDelete,
  onClose,
  onConfirm,
  pending,
}: DeleteBranchModalProps) {
  return (
    <AlertDialog open={Boolean(branchToDelete)} onOpenChange={(open) => !open && onClose()}>
      <AlertDialogContent className="max-w-md rounded-2xl p-6">
        <AlertDialogHeader>
          <div className="flex items-center gap-3">
            <div className="p-2 bg-red-50 dark:bg-red-950/30 rounded-xl">
              <AlertTriangle size={18} className="text-red-500" />
            </div>
            <AlertDialogTitle className="text-base font-black text-slate-800 dark:text-slate-100">
              Xác nhận xóa
            </AlertDialogTitle>
          </div>
          <AlertDialogDescription className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed pt-2">
            Bạn có chắc chắn muốn xóa chi nhánh{' '}
            <span className="font-bold text-slate-800 dark:text-slate-100">
              "{branchToDelete?.name}"
            </span>
            ?
            <span className="block text-xs text-red-500 mt-2 font-medium">
              Hành động này không thể hoàn tác. Dữ liệu tồn kho liên quan cũng có thể bị ảnh hưởng.
            </span>
          </AlertDialogDescription>
        </AlertDialogHeader>

        <AlertDialogFooter className="mt-4">
          <AlertDialogCancel
            onClick={onClose}
            className="px-5 py-2.5 text-sm font-semibold rounded-xl cursor-pointer"
          >
            Hủy
          </AlertDialogCancel>
          <AlertDialogAction
            onClick={onConfirm}
            disabled={pending}
            className="px-5 py-2.5 text-sm font-bold text-white bg-gradient-to-r from-red-500 to-rose-600 hover:from-rose-600 hover:to-red-700 rounded-xl shadow-md cursor-pointer border-none"
          >
            {pending ? 'Đang xóa...' : 'Xóa chi nhánh'}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
