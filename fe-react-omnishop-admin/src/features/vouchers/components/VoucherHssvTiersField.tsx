import { useFieldArray, useFormContext } from 'react-hook-form';
import { Plus, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import type { VoucherFormInput } from '../voucher.schema';

export function VoucherHssvTiersField() {
  const {
    register,
    control,
    formState: { errors },
  } = useFormContext<VoucherFormInput>();

  const { fields, append, remove } = useFieldArray({
    control,
    name: 'hssvTiers',
  });

  return (
    <div className="md:col-span-2 space-y-3 bg-purple-50/50 dark:bg-purple-950/20 p-3 rounded-xl border border-purple-100 dark:border-purple-900/50">
      <div className="flex items-center justify-between">
        <span className="text-xs font-bold text-purple-700 dark:text-purple-400">
          Cấu hình tầng giảm thành viên ưu đãi
        </span>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="text-xs text-purple-600 font-bold hover:bg-purple-100 cursor-pointer gap-1"
          onClick={() => append({ minOrderValue: 0, discountAmount: 0 })}
        >
          <Plus size={14} /> Thêm tầng
        </Button>
      </div>

      {fields.map((field, idx) => (
        <div
          key={field.id}
          className="grid grid-cols-1 md:grid-cols-2 gap-3 items-start"
        >
          <div className="space-y-1">
            <span className="text-[10px] font-bold text-slate-400 block uppercase">
              Đơn tối thiểu (VNĐ)
            </span>
            <Input
              type="number"
              className="py-2 h-9 rounded-lg border-slate-200 text-xs"
              {...register(`hssvTiers.${idx}.minOrderValue`)}
            />
          </div>
          <div className="space-y-1 relative">
            <span className="text-[10px] font-bold text-slate-400 block uppercase">
              Số tiền giảm (VNĐ)
            </span>
            <Input
              type="number"
              className="py-2 h-9 rounded-lg border-slate-200 text-xs pr-8"
              {...register(`hssvTiers.${idx}.discountAmount`)}
            />
            {fields.length > 1 && (
              <button
                type="button"
                onClick={() => remove(idx)}
                className="absolute right-2 bottom-2 text-red-500 cursor-pointer"
                aria-label="Xóa tầng"
              >
                <X size={14} />
              </button>
            )}
          </div>
        </div>
      ))}
      {errors.hssvTiers && (
        <p className="text-xs text-red-500">{errors.hssvTiers.message}</p>
      )}
    </div>
  );
}
