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
import { useAdminAuthStore } from '@/features/auth/auth.store';

interface DeleteOrderModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => Promise<unknown>;
  orderId: string;
  isPending?: boolean;
}

export function DeleteOrderModal({
  isOpen,
  onClose,
  onConfirm,
  orderId,
  isPending = false,
}: DeleteOrderModalProps) {
  const isAdmin = useAdminAuthStore((s) => s.user?.role === 'admin');
  if (!isAdmin) return null;

  return (
    <AlertDialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle className="text-red-600">
            Xóa vĩnh viễn đơn hàng?
          </AlertDialogTitle>
          <AlertDialogDescription>
            Hành động này sẽ gỡ bỏ vĩnh viễn đơn hàng{' '}
            <strong className="font-mono text-slate-800 dark:text-slate-100">{orderId}</strong>{' '}
            khỏi hệ thống kế toán. Hành động này không thể hoàn tác.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isPending}>Hủy bỏ</AlertDialogCancel>
          <AlertDialogAction
            disabled={isPending}
            onClick={(e) => {
              e.preventDefault();
              void onConfirm().catch(() => undefined);
            }}
            className="bg-didongviet-red hover:bg-didongviet-dark-red text-white"
          >
            {isPending ? 'Đang xóa...' : 'Xóa ngay'}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
