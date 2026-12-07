import { useMemo } from 'react';
import type { FieldErrors, UseFormRegister } from 'react-hook-form';
import { Plus, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import type { Category, CategoryFaq } from '@/types';
import type { CategoryFormValues } from '../categories.schema';
import { getCategoryParentId } from '../categories.types';
import { CategorySelectDropdown } from '../components/CategorySelectDropdown';

interface CategoryFormFieldsProps {
  categoriesData: Category[];
  selectedCategory?: Category | null;
  register: UseFormRegister<CategoryFormValues>;
  errors: FieldErrors<CategoryFormValues>;
  parentCategory: string | null;
  onParentChange: (id: string | null) => void;
  isActive: boolean;
  onActiveChange: (active: boolean) => void;
  faqs?: CategoryFaq[];
  onFaqsChange?: (faqs: CategoryFaq[]) => void;
}

export function CategoryFormFields({
  categoriesData,
  selectedCategory,
  register,
  errors,
  parentCategory,
  onParentChange,
  isActive,
  onActiveChange,
  faqs = [],
  onFaqsChange,
}: CategoryFormFieldsProps) {
  const validCategoriesData = useMemo(() => {
    if (!selectedCategory) return categoriesData;

    const forbiddenIds = new Set<string>([selectedCategory._id]);
    const findChildren = (parentId: string) => {
      categoriesData
        .filter((c) => String(getCategoryParentId(c)) === String(parentId))
        .forEach((child) => {
          forbiddenIds.add(child._id);
          findChildren(child._id);
        });
    };
    findChildren(selectedCategory._id);

    return categoriesData.filter((cat) => !forbiddenIds.has(cat._id));
  }, [categoriesData, selectedCategory]);

  return (
    <div className="space-y-4 flex-1 overflow-y-auto text-sm">
      <div className="space-y-1.5">
        <Label className="text-xs font-bold text-slate-500 uppercase tracking-wide">
          Tên Danh Mục
        </Label>
        <Input
          placeholder="Ví dụ: iPhone 17 Series"
          className="py-5 rounded-xl border-slate-200 text-sm"
          {...register('name')}
        />
        {errors.name && <p className="text-xs text-red-500">{errors.name.message}</p>}
      </div>

      <div className="space-y-1.5">
        <Label className="text-xs font-bold text-slate-500 uppercase tracking-wide">
          Mô tả ngành hàng
        </Label>
        <Input
          placeholder="Thiết bị di động đỉnh cao từ nhà Táo..."
          className="py-5 rounded-xl border-slate-200 text-sm"
          {...register('description')}
        />
      </div>

      <div className="space-y-1.5">
        <Label className="text-xs font-bold text-slate-500 uppercase tracking-wide">
          Đường dẫn Ảnh danh mục (URL)
        </Label>
        <Input
          placeholder="Ví dụ: https://example.com/image.png"
          className="py-5 rounded-xl border-slate-200 text-sm"
          {...register('image')}
        />
      </div>

      <div className="space-y-1.5">
        <Label className="text-xs font-bold text-slate-500 uppercase tracking-wide">
          Danh mục cha
        </Label>
        <CategorySelectDropdown
          categoriesData={validCategoriesData}
          value={parentCategory || 'root'}
          onChange={(id) => onParentChange(id === 'root' ? null : id)}
          showSpecialOptions={false}
          showNoneOption
        />
      </div>

      <div className="space-y-1.5">
        <Label className="text-xs font-bold text-slate-500 uppercase tracking-wide">
          Thương hiệu (Ngăn cách bằng dấu phẩy)
        </Label>
        <Input
          placeholder="Ví dụ: Apple, Samsung, Xiaomi"
          className="py-5 rounded-xl border-slate-200 text-sm"
          {...register('brandsText')}
        />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <Label className="text-xs font-bold text-slate-500 uppercase tracking-wide">
            Thứ tự hiển thị
          </Label>
          <Input
            type="number"
            className="py-5 rounded-xl border-slate-200 text-sm"
            {...register('displayOrder', { valueAsNumber: true })}
          />
          {errors.displayOrder && (
            <p className="text-xs text-red-500">{errors.displayOrder.message}</p>
          )}
        </div>

        <div className="space-y-1.5">
          <Label className="text-xs font-bold text-slate-500 uppercase tracking-wide">
            Kích hoạt ngay
          </Label>
          <select
            value={isActive ? 'true' : 'false'}
            onChange={(e) => onActiveChange(e.target.value === 'true')}
            className="w-full h-10 px-3 border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900 text-xs md:text-sm outline-none font-bold text-slate-600 dark:text-slate-300"
          >
            <option value="true">Hiển thị trên Menu</option>
            <option value="false">Ẩn tạm thời</option>
          </select>
        </div>
      </div>

      <div className="space-y-1.5">
        <Label className="text-xs font-bold text-slate-500 uppercase tracking-wide">
          Thuộc tính biến thể (cách nhau dấu phẩy)
        </Label>
        <Input
          placeholder="Ví dụ: Màu sắc, Size hoặc Dung tích, Mùi hương"
          className="py-5 rounded-xl border-slate-200 text-sm"
          {...register('variantAttributesText')}
        />
      </div>

      <div className="space-y-1.5">
        <Label className="text-xs font-bold text-slate-500 uppercase tracking-wide">
          Mẫu thông số kỹ thuật (cách nhau dấu phẩy)
        </Label>
        <Input
          placeholder="Ví dụ: Chất liệu, Xuất xứ, Bảo hành"
          className="py-5 rounded-xl border-slate-200 text-sm"
          {...register('specTemplatesText')}
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <Label className="text-xs font-bold text-slate-500 uppercase tracking-wide">
            Icon (Lucide name)
          </Label>
          <Input
            placeholder="VD: Smartphone, Shirt, Sparkles"
            className="py-5 rounded-xl border-slate-200 text-sm"
            {...register('iconName')}
          />
        </div>
        <div className="space-y-1.5">
          <Label className="text-xs font-bold text-slate-500 uppercase tracking-wide">
            SEO Title
          </Label>
          <Input
            placeholder="Tiêu đề SEO danh mục"
            className="py-5 rounded-xl border-slate-200 text-sm"
            {...register('seoTitle')}
          />
        </div>
      </div>

      <div className="space-y-1.5">
        <Label className="text-xs font-bold text-slate-500 uppercase tracking-wide">
          Nội dung SEO danh mục
        </Label>
        <Textarea
          rows={2}
          placeholder="Mô tả SEO chi tiết cho trang danh mục..."
          {...register('seoContent')}
        />
      </div>

      {onFaqsChange && (
        <div className="space-y-2 border-t border-slate-100 pt-3">
          <div className="flex items-center justify-between">
            <Label className="text-xs font-bold text-slate-500 uppercase tracking-wide">
              Câu hỏi thường gặp (FAQs)
            </Label>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => onFaqsChange([...faqs, { question: '', answer: '' }])}
            >
              <Plus size={13} className="mr-1" />
              Thêm FAQ
            </Button>
          </div>
          {faqs.map((faq, idx) => (
            <div key={idx} className="p-2.5 rounded-lg border border-slate-200 space-y-2">
              <div className="flex gap-2">
                <Input
                  value={faq.question}
                  placeholder="Câu hỏi..."
                  onChange={(e) => {
                    const next = [...faqs];
                    next[idx] = { ...faq, question: e.target.value };
                    onFaqsChange(next);
                  }}
                />
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  className="text-red-500 shrink-0"
                  onClick={() => onFaqsChange(faqs.filter((_, i) => i !== idx))}
                >
                  <Trash2 size={14} />
                </Button>
              </div>
              <Input
                value={faq.answer}
                placeholder="Câu trả lời..."
                onChange={(e) => {
                  const next = [...faqs];
                  next[idx] = { ...faq, answer: e.target.value };
                  onFaqsChange(next);
                }}
              />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
