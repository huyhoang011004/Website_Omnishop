'use client';

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';

interface RemoveCartItemDialogProps {
  open: boolean;
  count: number;
  loading?: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => void;
}

export default function RemoveCartItemDialog({
  open,
  count,
  loading = false,
  onOpenChange,
  onConfirm,
}: RemoveCartItemDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className='max-w-sm rounded-2xl'>
        <DialogHeader>
          <DialogTitle className='text-sm font-black text-slate-800 uppercase'>
            Xác nhận xóa sản phẩm
          </DialogTitle>
          <DialogDescription className='text-xs text-slate-500'>
            Bạn có chắc chắn muốn xóa {count} sản phẩm đã chọn khỏi giỏ hàng?
          </DialogDescription>
        </DialogHeader>
        <DialogFooter className='gap-2 sm:gap-2'>
          <Button
            type='button'
            variant='outline'
            onClick={() => onOpenChange(false)}
            disabled={loading}
            className='text-xs font-bold rounded-xl cursor-pointer'
          >
            Hủy
          </Button>
          <Button
            type='button'
            onClick={onConfirm}
            disabled={loading}
            className='bg-primary hover:bg-red-700 text-white text-xs font-bold rounded-xl cursor-pointer'
          >
            {loading ? 'Đang xóa...' : 'Xóa sản phẩm'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
