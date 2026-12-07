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
import type { FlashSale } from '../flashsale.types';

interface DeleteFlashSaleModalProps {
  flashSale: FlashSale | null;
  onClose: () => void;
  onConfirm: (id: string) => Promise<unknown>;
  isPending: boolean;
}

export function DeleteFlashSaleModal({
  flashSale,
  onClose,
  onConfirm,
  isPending,
}: DeleteFlashSaleModalProps) {
  return (
    <AlertDialog open={Boolean(flashSale)} onOpenChange={(open) => !open && onClose()}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle className="text-red-600">
            Xóa chiến dịch Flash Sale?
          </AlertDialogTitle>
          <AlertDialogDescription>
            Bạn có chắc chắn muốn xóa đợt Flash Sale{' '}
            <strong>{flashSale?.name}</strong>? Hành động này không thể hoàn tác.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isPending}>Hủy bỏ</AlertDialogCancel>
          <AlertDialogAction
            disabled={isPending}
            onClick={(e) => {
              e.preventDefault();
              if (flashSale) {
                void onConfirm(flashSale._id).catch(() => undefined);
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
