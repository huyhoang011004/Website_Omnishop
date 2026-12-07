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
import type { Category } from '@/types';

interface DeleteCategoryModalProps {
  selectedCategory: Category | null;
  onClose: () => void;
  onConfirm: () => void;
  pending: boolean;
}

export function DeleteCategoryModal({
  selectedCategory,
  onClose,
  onConfirm,
  pending,
}: DeleteCategoryModalProps) {
  return (
    <AlertDialog open={Boolean(selectedCategory)} onOpenChange={(open) => !open && onClose()}>
      <AlertDialogContent className="max-w-sm rounded-2xl p-6 text-center">
        <AlertDialogHeader className="items-center text-center">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-red-50 dark:bg-red-950/30 text-red-500 mb-2 border border-red-200 dark:border-red-900/50">
            <ShieldAlert size={24} />
          </div>
          <AlertDialogTitle className="font-extrabold text-base text-red-600">
            Xóa Danh mục?
          </AlertDialogTitle>
          <AlertDialogDescription className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
            Bạn có chắc chắn muốn xóa danh mục <strong>{selectedCategory?.name}</strong>? Thao tác
            này sẽ gỡ bỏ liên kết nhóm hàng của các sản phẩm đang nằm trong danh mục này.
          </AlertDialogDescription>
        </AlertDialogHeader>

        <AlertDialogFooter className="flex-col sm:flex-col gap-2 mt-4">
          <AlertDialogAction
            onClick={onConfirm}
            disabled={pending}
            className="w-full bg-didongviet-red hover:bg-didongviet-dark-red text-white rounded-xl cursor-pointer border-none py-5 px-4 font-semibold shadow-md"
          >
            {pending ? 'Đang xóa...' : 'Xóa ngay'}
          </AlertDialogAction>
          <AlertDialogCancel
            onClick={onClose}
            className="w-full rounded-xl border-slate-200 dark:border-slate-700 cursor-pointer py-5 px-4 font-semibold text-slate-500"
          >
            Hủy bỏ
          </AlertDialogCancel>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
