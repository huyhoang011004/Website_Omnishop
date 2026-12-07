import { useEffect, useState } from 'react';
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
import { Label } from '@/components/ui/label';
import type { CategoryTreeNode } from '@/features/categories/categories.types';
import {
  homeSectionSchema,
  type HomeSectionFormValues,
} from '../home-sections.schema';
import type { HomeSection, HomeSectionPayload } from '../home-sections.types';

interface HomeSectionFormModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editingSection: HomeSection | null;
  categories: CategoryTreeNode[];
  isSubmitting: boolean;
  onSubmit: (payload: HomeSectionPayload) => Promise<void>;
}

const DEFAULT_VALUES: HomeSectionFormValues = {
  title: '',
  subtitle: '',
  category: '',
  brandFilterText: '',
  themeColor: '#be1e2d',
  limit: 10,
  order: 0,
  isActive: true,
};

export function HomeSectionFormModal({
  open,
  onOpenChange,
  editingSection,
  categories,
  isSubmitting,
  onSubmit,
}: HomeSectionFormModalProps) {
  const [values, setValues] = useState<HomeSectionFormValues>(DEFAULT_VALUES);

  useEffect(() => {
    if (!open) return;
    if (editingSection) {
      const catId =
        typeof editingSection.category === 'object' && editingSection.category
          ? editingSection.category._id
          : (editingSection.category ?? '');
      setValues({
        title: editingSection.title,
        subtitle: editingSection.subtitle ?? '',
        category: catId,
        brandFilterText: (editingSection.brandFilter ?? []).join(', '),
        themeColor: editingSection.themeColor || '#be1e2d',
        limit: editingSection.limit ?? 10,
        order: editingSection.order ?? 0,
        isActive: editingSection.isActive ?? true,
      });
    } else {
      setValues(DEFAULT_VALUES);
    }
  }, [open, editingSection]);

  const handleSubmit = async () => {
    const parsed = homeSectionSchema.safeParse(values);
    if (!parsed.success) {
      toast.error(parsed.error.issues[0]?.message || 'Dữ liệu không hợp lệ');
      return;
    }

    const brandFilter = parsed.data.brandFilterText
      .split(',')
      .map((b) => b.trim())
      .filter(Boolean);

    await onSubmit({
      title: parsed.data.title,
      subtitle: parsed.data.subtitle,
      category: parsed.data.category ? parsed.data.category : null,
      brandFilter,
      themeColor: parsed.data.themeColor,
      limit: parsed.data.limit,
      order: parsed.data.order,
      isActive: parsed.data.isActive,
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>
            {editingSection ? 'Cập nhật Block Trang chủ' : 'Thêm Block Trang chủ'}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4 py-2">
          <div className="space-y-1.5">
            <Label htmlFor="hs-title">Tiêu đề block *</Label>
            <Input
              id="hs-title"
              value={values.title}
              onChange={(e) => setValues((p) => ({ ...p, title: e.target.value }))}
              placeholder="VD: Sản phẩm bán chạy"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="hs-subtitle">Mô tả ngắn</Label>
            <Input
              id="hs-subtitle"
              value={values.subtitle}
              onChange={(e) => setValues((p) => ({ ...p, subtitle: e.target.value }))}
              placeholder="VD: Ưu đãi đặc biệt tuần này"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="hs-category">Danh mục nguồn</Label>
            <select
              id="hs-category"
              value={values.category ?? ''}
              onChange={(e) => setValues((p) => ({ ...p, category: e.target.value }))}
              className="w-full h-10 px-3 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
            >
              <option value="">Tất cả danh mục</option>
              {categories.map((cat) => (
                <option key={cat._id} value={cat._id}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="hs-brands">Lọc thương hiệu (cách nhau dấu phẩy)</Label>
            <Input
              id="hs-brands"
              value={values.brandFilterText}
              onChange={(e) =>
                setValues((p) => ({ ...p, brandFilterText: e.target.value }))
              }
              placeholder="VD: Apple, Samsung"
            />
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="hs-color">Màu chủ đề</Label>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={values.themeColor}
                  onChange={(e) =>
                    setValues((p) => ({ ...p, themeColor: e.target.value }))
                  }
                  className="h-9 w-10 rounded border cursor-pointer"
                />
                <Input
                  id="hs-color"
                  value={values.themeColor}
                  onChange={(e) =>
                    setValues((p) => ({ ...p, themeColor: e.target.value }))
                  }
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="hs-limit">Số lượng SP</Label>
              <Input
                id="hs-limit"
                type="number"
                min={1}
                max={50}
                value={values.limit}
                onChange={(e) =>
                  setValues((p) => ({ ...p, limit: Number(e.target.value) || 10 }))
                }
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="hs-order">Thứ tự</Label>
              <Input
                id="hs-order"
                type="number"
                min={0}
                value={values.order}
                onChange={(e) =>
                  setValues((p) => ({ ...p, order: Number(e.target.value) || 0 }))
                }
              />
            </div>
          </div>

          <label className="flex items-center gap-2 text-sm cursor-pointer">
            <input
              type="checkbox"
              checked={values.isActive}
              onChange={(e) =>
                setValues((p) => ({ ...p, isActive: e.target.checked }))
              }
              className="h-4 w-4 accent-primary"
            />
            Hiển thị block trên trang chủ
          </label>
        </div>

        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Hủy
          </Button>
          <Button
            type="button"
            disabled={isSubmitting}
            onClick={() => void handleSubmit()}
          >
            {isSubmitting ? 'Đang lưu...' : 'Lưu'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
