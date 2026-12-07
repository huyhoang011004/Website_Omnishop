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
import type { Voucher } from '../voucher.types';

interface DeleteVoucherModalProps {
  voucher: Voucher | null;
  onClose: () => void;
  onConfirm: (id: string) => Promise<unknown>;
  isPending: boolean;
}

export function DeleteVoucherModal({
  voucher,
  onClose,
  onConfirm,
  isPending,
}: DeleteVoucherModalProps) {
  return (
    <AlertDialog open={Boolean(voucher)} onOpenChange={(open) => !open && onClose()}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle className="text-red-600">
            Xóa vĩnh viễn Voucher?
          </AlertDialogTitle>
          <AlertDialogDescription>
            Bạn có chắc chắn muốn xóa mã voucher{' '}
            <strong>{voucher?.code}</strong>? Mã này sẽ bị xóa khỏi hệ thống và
            khách hàng không thể tiếp tục sử dụng.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isPending}>Hủy bỏ</AlertDialogCancel>
          <AlertDialogAction
            disabled={isPending}
            onClick={(e) => {
              e.preventDefault();
              if (voucher) {
                void onConfirm(voucher._id).catch(() => undefined);
              }
            }}
            className="bg-didongviet-red hover:bg-didongviet-dark-red text-white"
          >
            {isPending ? 'Đang xóa...' : 'Xóa bỏ'}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
