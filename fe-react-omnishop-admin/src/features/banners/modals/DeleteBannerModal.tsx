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
import type { Banner } from '../banner.types';

interface DeleteBannerModalProps {
  banner: Banner | null;
  onClose: () => void;
  onConfirm: (id: string) => Promise<unknown>;
  isPending: boolean;
}

export function DeleteBannerModal({
  banner,
  onClose,
  onConfirm,
  isPending,
}: DeleteBannerModalProps) {
  return (
    <AlertDialog open={Boolean(banner)} onOpenChange={(open) => !open && onClose()}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle className="text-red-600">
            Xóa Banner?
          </AlertDialogTitle>
          <AlertDialogDescription>
            Bạn có chắc muốn xóa banner <strong>{banner?.title}</strong>? Banner
            này sẽ bị gỡ khỏi trang chủ ngay lập tức.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isPending}>Hủy bỏ</AlertDialogCancel>
          <AlertDialogAction
            disabled={isPending}
            onClick={(e) => {
              e.preventDefault();
              if (banner) {
                void onConfirm(banner._id).catch(() => undefined);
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
