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

interface CancelReceiptConfirmModalProps {
  receiptId: string | null;
  onClose: () => void;
  onConfirm: (receiptId: string) => Promise<unknown>;
  isPending: boolean;
}

export function CancelReceiptConfirmModal({
  receiptId,
  onClose,
  onConfirm,
  isPending,
}: CancelReceiptConfirmModalProps) {
  return (
    <AlertDialog open={Boolean(receiptId)} onOpenChange={(open) => !open && onClose()}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle className="text-red-600">
            Xác nhận hủy phiếu nhập kho?
          </AlertDialogTitle>
          <AlertDialogDescription>
            Bạn có chắc chắn muốn hủy phiếu nhập kho này? Số lượng tồn kho tương ứng tại chi nhánh
            sẽ bị giảm đi.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isPending}>Đóng</AlertDialogCancel>
          <AlertDialogAction
            disabled={isPending}
            onClick={(e) => {
              e.preventDefault();
              if (receiptId) {
                void onConfirm(receiptId).catch(() => undefined);
              }
            }}
            className="bg-didongviet-red hover:bg-didongviet-dark-red text-white"
          >
            {isPending ? 'Đang hủy...' : 'Xác nhận hủy'}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
