import { useEffect, useState } from 'react';
import { FileSpreadsheet, Plus } from 'lucide-react';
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
import { Textarea } from '@/components/ui/textarea';
import type { Branch } from '@/types';
import { createReceiptSchema } from '../inventory.schema';
import type { SelectedInventoryTarget } from '../inventory.types';

interface CreateReceiptModalProps {
  target: SelectedInventoryTarget | null;
  onClose: () => void;
  branches: Branch[];
  isPending: boolean;
  onSubmit: (quantity: number, notes?: string) => Promise<unknown>;
}

export function CreateReceiptModal({
  target,
  onClose,
  branches,
  isPending,
  onSubmit,
}: CreateReceiptModalProps) {
  const [quantity, setQuantity] = useState(10);
  const [notes, setNotes] = useState('');

  useEffect(() => {
    if (target) {
      setQuantity(10);
      setNotes('');
    }
  }, [target]);

  if (!target) return null;

  const { product, variantIndex, branchId } = target;
  const variant = product.variants[variantIndex];
  const branch = branches.find((b) => b._id === branchId);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = createReceiptSchema.safeParse({ quantity, notes });
    if (!parsed.success) {
      toast.error(parsed.error.issues[0]?.message ?? 'Thông tin phiếu nhập không hợp lệ');
      return;
    }
    void onSubmit(parsed.data.quantity, parsed.data.notes || undefined).catch(() => undefined);
  };

  return (
    <Dialog open={Boolean(target)} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-md p-0 overflow-hidden">
        <DialogHeader className="px-6 py-4 bg-slate-50 dark:bg-slate-900 border-b border-slate-100 dark:border-slate-800">
          <DialogTitle className="flex items-center gap-2 text-base font-bold">
            <FileSpreadsheet size={18} className="text-didongviet-red" />
            Lập Phiếu Nhập Kho Bổ Sung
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
                Nhập về kho chi nhánh
              </span>
              <p className="font-bold text-sm bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-400 px-2.5 py-1.5 rounded-lg border border-emerald-100 dark:border-emerald-900/50 inline-flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-emerald-500" />
                {branch?.name || 'Chi nhánh chưa xác định'}
              </p>
            </div>

            <div>
              <label className="text-xs font-bold text-slate-400 uppercase tracking-wider block mb-1.5">
                Số lượng nhập hàng (máy)
              </label>
              <Input
                type="number"
                min={1}
                max={99999}
                required
                value={quantity}
                onChange={(e) => setQuantity(Number.parseInt(e.target.value, 10) || 0)}
                className="h-10 text-center font-bold text-emerald-600 text-base rounded-lg"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-slate-400 uppercase tracking-wider block mb-1.5">
                Ghi chú nhập kho (không bắt buộc)
              </label>
              <Textarea
                placeholder="Nhập lý do hoặc thông tin nhà cung cấp, số hóa đơn..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                rows={3}
                className="resize-none text-xs md:text-sm"
              />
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
                <Plus size={16} />
              )}
              Tạo phiếu nhập kho
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
