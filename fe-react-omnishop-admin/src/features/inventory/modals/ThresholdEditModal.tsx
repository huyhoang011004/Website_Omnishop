import { useEffect, useState } from 'react';
import { ShieldAlert, Sliders } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { thresholdSchema } from '../inventory.schema';

interface ThresholdEditModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentThreshold: number;
  isPending: boolean;
  onSubmit: (newThreshold: number) => Promise<unknown>;
}

export function ThresholdEditModal({
  isOpen,
  onClose,
  currentThreshold,
  isPending,
  onSubmit,
}: ThresholdEditModalProps) {
  const [threshold, setThreshold] = useState(currentThreshold);

  useEffect(() => {
    if (isOpen) {
      setThreshold(currentThreshold);
    }
  }, [isOpen, currentThreshold]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = thresholdSchema.safeParse({ threshold });
    if (!parsed.success) {
      toast.error(parsed.error.issues[0]?.message ?? 'Ngưỡng cảnh báo không hợp lệ');
      return;
    }
    void onSubmit(parsed.data.threshold).catch(() => undefined);
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-sm p-0 overflow-hidden">
        <DialogHeader className="px-6 py-4 bg-slate-50 dark:bg-slate-900 border-b border-slate-100 dark:border-slate-800">
          <DialogTitle className="flex items-center gap-2 text-base font-bold">
            <Sliders size={18} className="text-didongviet-red" />
            Ngưỡng Cảnh Báo Tồn Kho
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit}>
          <div className="p-6 space-y-4 text-sm text-slate-600 dark:text-slate-300">
            <p className="text-xs text-slate-400 font-bold uppercase tracking-wider">
              Thiết lập hệ thống
            </p>
            <p className="text-xs leading-relaxed text-slate-500">
              Thay đổi số lượng tối thiểu để kích hoạt nhãn <strong>&quot;Cần bổ sung&quot;</strong>{' '}
              và đưa sản phẩm vào bảng cảnh báo tồn kho sắp hết hàng.
            </p>

            <div>
              <label className="text-xs font-bold text-slate-400 uppercase tracking-wider block mb-1.5">
                Ngưỡng cảnh báo tối thiểu (máy)
              </label>
              <Input
                type="number"
                min={0}
                max={500}
                required
                value={threshold}
                onChange={(e) => setThreshold(Number.parseInt(e.target.value, 10) || 0)}
                className="h-10 text-center font-bold text-didongviet-red text-lg rounded-lg"
              />
            </div>

            <div className="bg-red-50/50 dark:bg-red-950/20 border border-red-100 dark:border-red-900/40 p-3 rounded-lg text-[11px] text-red-700 dark:text-red-300 leading-relaxed flex items-start gap-1.5">
              <ShieldAlert size={14} className="flex-shrink-0 mt-0.5" />
              <span>
                Ngưỡng này áp dụng chung cho tất cả các chi nhánh cửa hàng trên toàn hệ thống.
              </span>
            </div>
          </div>

          <DialogFooter className="px-6 py-4 bg-slate-50 dark:bg-slate-900 border-t border-slate-100 dark:border-slate-800">
            <Button type="button" onClick={onClose} variant="outline" disabled={isPending}>
              Hủy
            </Button>
            <Button
              type="submit"
              disabled={isPending}
              className="bg-didongviet-red hover:bg-didongviet-dark-red text-white flex items-center gap-1.5"
            >
              {isPending && (
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
              )}
              Cập nhật cấu hình
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
