import { useRef, useState } from 'react';
import { Image as ImageIcon, Link2, Star, Upload, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { resolveImageUrl } from '@/lib/utils';
import type { ProductImageSlot } from '../product.types';

interface ProductImagesManagerComponentProps {
  imageSlots: ProductImageSlot[];
  onAddFiles: (files: FileList | null) => void;
  onAddUrl: (url: string) => void;
  onRemoveSlot: (slotId: string) => void;
  onSetThumbnail: (slotId: string) => void;
}

export function ProductImagesManagerComponent({
  imageSlots,
  onAddFiles,
  onAddUrl,
  onRemoveSlot,
  onSetThumbnail,
}: ProductImagesManagerComponentProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [urlDialogOpen, setUrlDialogOpen] = useState(false);
  const [urlInput, setUrlInput] = useState('');

  const handleConfirmUrl = () => {
    if (!urlInput.trim()) return;
    onAddUrl(urlInput);
    setUrlInput('');
    setUrlDialogOpen(false);
  };

  return (
    <div className="space-y-3 bg-slate-50 p-4 rounded-xl border border-slate-100">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-black text-slate-700 uppercase flex items-center gap-1.5">
          <ImageIcon size={14} className="text-didongviet-red" />
          Hình ảnh sản phẩm ({imageSlots.length}/6)
        </span>
        <div className="flex items-center gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            multiple
            className="hidden"
            onChange={(e) => {
              onAddFiles(e.target.files);
              e.target.value = '';
            }}
          />
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={imageSlots.length >= 6}
            onClick={() => fileInputRef.current?.click()}
            className="text-xs font-semibold cursor-pointer"
          >
            <Upload size={13} className="mr-1.5" />
            Tải ảnh lên
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={imageSlots.length >= 6}
            onClick={() => setUrlDialogOpen(true)}
            className="text-xs font-semibold cursor-pointer"
          >
            <Link2 size={13} className="mr-1.5" />
            Thêm URL
          </Button>
        </div>
      </div>

      {imageSlots.length === 0 ? (
        <div className="h-28 rounded-xl border border-dashed border-slate-200 bg-white flex items-center justify-center text-xs text-slate-400">
          Chưa có hình ảnh. Nhấn &quot;Tải ảnh lên&quot; hoặc &quot;Thêm URL&quot;.
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3">
          {imageSlots.map((slot) => (
            <div
              key={slot.id}
              className={`relative h-28 rounded-xl border bg-white p-1.5 flex items-center justify-center overflow-hidden ${
                slot.isThumbnail ? 'border-didongviet-red ring-1 ring-didongviet-red' : 'border-slate-200'
              }`}
            >
              <img
                src={resolveImageUrl(slot.url)}
                alt="Product preview"
                className="h-full w-full object-contain"
              />
              <button
                type="button"
                onClick={() => onRemoveSlot(slot.id)}
                className="absolute top-1 right-1 bg-black/60 text-white rounded-full p-0.5 cursor-pointer hover:bg-red-600"
                title="Xóa ảnh"
              >
                <X size={12} />
              </button>
              <button
                type="button"
                onClick={() => onSetThumbnail(slot.id)}
                className={`absolute bottom-1 left-1 px-1.5 py-0.5 rounded text-[10px] font-bold flex items-center gap-0.5 cursor-pointer ${
                  slot.isThumbnail
                    ? 'bg-didongviet-red text-white'
                    : 'bg-slate-800/70 text-white hover:bg-slate-900'
                }`}
                title="Đặt làm ảnh đại diện"
              >
                <Star size={10} />
                {slot.isThumbnail ? 'Chính' : 'Chọn'}
              </button>
            </div>
          ))}
        </div>
      )}

      <Dialog open={urlDialogOpen} onOpenChange={setUrlDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-sm font-bold">
              <ImageIcon size={16} className="text-didongviet-red" />
              Nhập liên kết hình ảnh
            </DialogTitle>
          </DialogHeader>
          <Input
            value={urlInput}
            onChange={(e) => setUrlInput(e.target.value)}
            placeholder="https://example.com/product.jpg"
            className="text-xs"
          />
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setUrlDialogOpen(false)}
            >
              Hủy
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={handleConfirmUrl}
              className="bg-didongviet-red text-white hover:bg-red-700"
            >
              Thêm ảnh
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
