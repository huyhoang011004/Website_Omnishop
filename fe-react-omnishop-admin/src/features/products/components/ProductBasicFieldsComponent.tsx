import type { UseFormReturn } from 'react-hook-form';
import { Video } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { CategorySelectDropdown } from '@/features/categories/components/CategorySelectDropdown';
import type { Category } from '@/types';
import type { ProductFormValues } from '../product.schema';

interface ProductBasicFieldsComponentProps {
  form: UseFormReturn<ProductFormValues>;
  categories: Category[];
}

export function ProductBasicFieldsComponent({
  form,
  categories,
}: ProductBasicFieldsComponentProps) {
  const {
    register,
    watch,
    setValue,
    formState: { errors },
  } = form;

  const selectedCategory = watch('category');
  const isUsed = watch('isUsed');

  return (
    <div className="space-y-4">
      <div className="space-y-1.5">
        <label className="text-xs font-bold text-slate-500 uppercase flex items-center gap-1">
          <Video size={14} className="text-red-600" />
          Liên kết video YouTube
        </label>
        <Input
          {...register('video')}
          placeholder="https://www.youtube.com/watch?v=..."
          className="py-5 rounded-xl text-sm"
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="space-y-1.5">
          <label className="text-xs font-bold text-slate-500 uppercase">
            Tên sản phẩm chính *
          </label>
          <Input
            {...register('name')}
            placeholder="Ví dụ: iPhone 16 Pro Max"
            className="py-5 rounded-xl text-sm"
          />
          {errors.name && (
            <p className="text-xs text-red-500">{errors.name.message}</p>
          )}
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-bold text-slate-500 uppercase">
            Ngành hàng / Danh mục *
          </label>
          <CategorySelectDropdown
            categoriesData={categories}
            value={selectedCategory}
            onChange={(id) => setValue('category', id, { shouldValidate: true })}
          />
          {errors.category && (
            <p className="text-xs text-red-500">{errors.category.message}</p>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="space-y-1.5">
          <label className="text-xs font-bold text-slate-500 uppercase">
            Thương hiệu *
          </label>
          <Input
            {...register('brand')}
            placeholder="Ví dụ: Apple, Samsung"
            className="py-5 rounded-xl text-sm"
          />
          {errors.brand && (
            <p className="text-xs text-red-500">{errors.brand.message}</p>
          )}
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-bold text-slate-500 uppercase">
            Trạng thái máy
          </label>
          <select
            value={String(isUsed)}
            onChange={(e) => setValue('isUsed', e.target.value === 'true')}
            className="w-full py-2.5 px-3 border border-slate-200 rounded-xl bg-white text-sm outline-hidden"
          >
            <option value="false">Máy Mới Nguyên Seal (100%)</option>
            <option value="true">Máy Cũ / Likenew Giá Rẻ</option>
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
        <div className="space-y-1.5">
          <label className="text-xs font-bold text-slate-500 uppercase">
            Ưu đãi D.Member (%)
          </label>
          <Input
            {...register('discountDMember')}
            type="number"
            min={0}
            max={100}
            className="py-5 rounded-xl text-sm"
          />
          {errors.discountDMember && (
            <p className="text-xs text-red-500">{errors.discountDMember.message}</p>
          )}
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-bold text-slate-500 uppercase">
            Trợ giá thu cũ đổi mới (VNĐ)
          </label>
          <Input
            {...register('tradeInBonus')}
            type="number"
            min={0}
            className="py-5 rounded-xl text-sm"
          />
          {errors.tradeInBonus && (
            <p className="text-xs text-red-500">{errors.tradeInBonus.message}</p>
          )}
        </div>
      </div>

      <div className="space-y-1.5">
        <label className="text-xs font-bold text-slate-500 uppercase">
          Mô tả tóm tắt thông số kỹ thuật
        </label>
        <textarea
          {...register('description')}
          placeholder="Mô tả sản phẩm..."
          rows={3}
          className="w-full p-2.5 border border-slate-200 rounded-xl bg-white text-xs outline-hidden"
        />
      </div>
    </div>
  );
}
