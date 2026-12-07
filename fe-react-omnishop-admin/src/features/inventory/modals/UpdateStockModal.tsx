import { useEffect, useState } from 'react';
import { Save, ShieldAlert } from 'lucide-react';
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
import type { Branch } from '@/types';
import { updateStockSchema } from '../inventory.schema';
import type { SelectedInventoryTarget } from '../inventory.types';

interface UpdateStockModalProps {
  target: SelectedInventoryTarget | null;
  onClose: () => void;
  branches: Branch[];
  isPending: boolean;
  onSubmit: (newStock: number) => Promise<unknown>;
}

export function UpdateStockModal({
  target,
  onClose,
  branches,
  isPending,
  onSubmit,
}: UpdateStockModalProps) {
  const [newStock, setNewStock] = useState(0);

  useEffect(() => {
    if (target) {
      setNewStock(target.currentStock);
    }
  }, [target]);

  if (!target) return null;

  const { product, variantIndex, branchId, currentStock } = target;
  const variant = product.variants[variantIndex];
  const branch = branches.find((b) => b._id === branchId);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = updateStockSchema.safeParse({ newStock });
    if (!parsed.success) {
      toast.error(parsed.error.issues[0]?.message ?? 'Số lượng tồn kho không hợp lệ');
      return;
    }
    void onSubmit(parsed.data.newStock).catch(() => undefined);
  };

  return (
    <Dialog open={Boolean(target)} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-md p-0 overflow-hidden">
        <DialogHeader className="px-6 py-4 bg-slate-50 dark:bg-slate-900 border-b border-slate-100 dark:border-slate-800">
          <DialogTitle className="flex items-center gap-2 text-base font-bold">
            <ShieldAlert size={18} className="text-amber-500" />
            Điều Chỉnh Tồn Kho Chi Nhánh
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit}>
          <div className="p-6 space-y-4 text-sm text-slate-600 dark:text-slate-300">
            <div>
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block mb-1">
                Sản phẩm
              </span>
              <p className="font-bold text-slate-900 dark:text-white text-base">{product.name}</p>
              {variant && (
                <p className="text-xs font-semibold text-slate-500 mt-1 bg-slate-100 dark:bg-slate-800 px-2 py-1 rounded inline-block">
                  Phiên bản: {variant.ram ? `${variant.ram} / ` : ''}
                  {variant.rom ? `${variant.rom} / ` : ''}
                  {variant.color} (SKU: {variant.sku || 'N/A'})
                </p>
              )}
            </div>

            <div>
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block mb-1">
                Chi nhánh điều chỉnh
              </span>
              <p className="font-bold text-sm bg-red-50/50 dark:bg-red-950/20 text-red-700 dark:text-red-400 px-2.5 py-1.5 rounded-lg border border-red-100 dark:border-red-900/50 inline-flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-red-500" />
                {branch?.name || 'Chi nhánh chưa xác định'}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-4 pt-2">
              <div>
                <label className="text-xs font-bold text-slate-400 uppercase tracking-wider block mb-1.5">
                  Tồn hiện tại
                </label>
                <div className="h-10 border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 rounded-lg flex items-center justify-center font-bold text-slate-700 dark:text-slate-200 text-base">
                  {currentStock} máy
                </div>
              </div>
              <div>
                <label className="text-xs font-bold text-slate-400 uppercase tracking-wider block mb-1.5">
                  Tồn kho mới
                </label>
                <Input
                  type="number"
                  min={0}
                  max={99999}
                  required
                  value={newStock}
                  onChange={(e) => setNewStock(Number.parseInt(e.target.value, 10) || 0)}
                  className="h-10 text-center font-bold text-didongviet-red text-base rounded-lg"
                />
              </div>
            </div>

            <div className="bg-amber-50 dark:bg-amber-950/30 p-3 rounded-lg border border-amber-100 dark:border-amber-900/50 text-xs text-amber-700 dark:text-amber-300 flex items-start gap-2 leading-relaxed">
              <ShieldAlert size={16} className="flex-shrink-0 mt-0.5" />
              <span>
                <strong>Cảnh báo:</strong> Thao tác này sẽ ghi đè trực tiếp số tồn kho thực tế của
                chi nhánh mà không tạo phiếu nhập.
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
              {isPending ? (
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
              ) : (
                <Save size={16} />
              )}
              Lưu thay đổi
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
