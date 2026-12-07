import { useEffect } from 'react';
import { FormProvider, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Settings, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { FlashSaleProductPickerComponent } from '../components/FlashSaleProductPickerComponent';
import {
  type FlashSaleFormInput,
  type FlashSaleFormValues,
  flashSaleSchema,
  toVnDateTimeLocalValue,
} from '../flashsale.schema';
import type { FlashSale } from '../flashsale.types';

interface FlashSaleFormModalProps {
  isOpen: boolean;
  editingFlashSale: FlashSale | null;
  onClose: () => void;
  onCreate: (values: FlashSaleFormValues) => Promise<unknown>;
  onUpdate: (id: string, values: FlashSaleFormValues) => Promise<unknown>;
  isPending: boolean;
}

const DEFAULT_VALUES: FlashSaleFormInput = {
  name: '',
  startDate: '',
  endDate: '',
  timeSlotsText: '9, 12, 15, 21',
  duration: 60,
  isActive: true,
  products: [],
};

export function FlashSaleFormModal({
  isOpen,
  editingFlashSale,
  onClose,
  onCreate,
  onUpdate,
  isPending,
}: FlashSaleFormModalProps) {
  const methods = useForm<FlashSaleFormInput, unknown, FlashSaleFormValues>({
    resolver: zodResolver(flashSaleSchema),
    defaultValues: DEFAULT_VALUES,
  });

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = methods;

  useEffect(() => {
    if (!isOpen) return;

    if (!editingFlashSale) {
      reset(DEFAULT_VALUES);
      return;
    }

    reset({
      name: editingFlashSale.name,
      startDate: toVnDateTimeLocalValue(editingFlashSale.startDate),
      endDate: toVnDateTimeLocalValue(editingFlashSale.endDate),
      timeSlotsText: editingFlashSale.timeSlots.join(', '),
      duration: editingFlashSale.duration || 60,
      isActive: editingFlashSale.isActive,
      products: editingFlashSale.products.map((item) => {
        const ref = typeof item.product === 'string' ? null : item.product;
        const rawPrice = ref?.variants?.[0]?.price ?? ref?.price ?? 0;
        const originalPrice =
          typeof rawPrice === 'number' ? rawPrice : Number(rawPrice) || 0;

        return {
          product: typeof item.product === 'string' ? item.product : item.product._id,
          name: ref?.name ?? 'Sản phẩm đã bị xóa',
          originalPrice,
          flashSalePrice: item.flashSalePrice,
          flashSaleStock: item.flashSaleStock,
          userLimit: item.userLimit ?? 1,
        };
      }),
    });
  }, [isOpen, editingFlashSale, reset]);

  if (!isOpen) return null;

  const handleClose = () => {
    reset(DEFAULT_VALUES);
    onClose();
  };

  const onFormSubmit = async (values: FlashSaleFormValues) => {
    try {
      if (editingFlashSale) {
        await onUpdate(editingFlashSale._id, values);
      } else {
        await onCreate(values);
      }
      reset(DEFAULT_VALUES);
    } catch {
      // Lỗi đã được xử lý qua toast trong mutation onError
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/40 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-4xl w-full shadow-2xl border border-slate-100 dark:border-slate-800 overflow-hidden flex flex-col max-h-[92vh]">
        <div className="p-5 border-b border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 flex items-center justify-between">
          <h3 className="font-black text-slate-900 dark:text-white text-base uppercase flex items-center gap-2">
            <Settings size={18} className="text-didongviet-red" />
            <span>
              {editingFlashSale
                ? 'Cập nhật chiến dịch'
                : 'Thêm chiến dịch Flash Sale mới'}
            </span>
          </h3>
          <button
            type="button"
            onClick={handleClose}
            className="text-slate-400 hover:text-slate-600 cursor-pointer p-1"
            aria-label="Đóng"
          >
            <X size={18} />
          </button>
        </div>

        <FormProvider {...methods}>
          <form
            onSubmit={handleSubmit(onFormSubmit)}
            className="p-6 space-y-5 overflow-y-auto flex-1 text-sm"
          >
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block uppercase">
                  Tên chiến dịch Flash Sale *
                </label>
                <input
                  type="text"
                  {...register('name')}
                  placeholder="Ví dụ: Giờ Vàng Giá Sốc Cuối Tuần"
                  className="w-full text-xs font-medium px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 dark:bg-slate-950 focus:border-didongviet-red outline-none"
                />
                {errors.name && (
                  <p className="text-xs text-red-600">{errors.name.message}</p>
                )}
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block uppercase">
                  Thời lượng mỗi khung giờ (phút) *
                </label>
                <input
                  type="number"
                  min={1}
                  {...register('duration')}
                  className="w-full text-xs font-medium px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 dark:bg-slate-950 focus:border-didongviet-red outline-none"
                />
                {errors.duration && (
                  <p className="text-xs text-red-600">{errors.duration.message}</p>
                )}
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block uppercase">
                  Thời gian bắt đầu *
                </label>
                <input
                  type="datetime-local"
                  {...register('startDate')}
                  className="w-full text-xs font-medium px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 dark:bg-slate-950 focus:border-didongviet-red outline-none"
                />
                {errors.startDate && (
                  <p className="text-xs text-red-600">{errors.startDate.message}</p>
                )}
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block uppercase">
                  Thời gian kết thúc *
                </label>
                <input
                  type="datetime-local"
                  {...register('endDate')}
                  className="w-full text-xs font-medium px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 dark:bg-slate-950 focus:border-didongviet-red outline-none"
                />
                {errors.endDate && (
                  <p className="text-xs text-red-600">{errors.endDate.message}</p>
                )}
              </div>

              <div className="space-y-1.5 md:col-span-2">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block uppercase">
                  Các khung giờ trong ngày (Ngăn cách bởi dấu phẩy) *
                </label>
                <input
                  type="text"
                  {...register('timeSlotsText')}
                  placeholder="Ví dụ: 9, 12, 15, 21"
                  className="w-full text-xs font-medium px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 dark:bg-slate-950 focus:border-didongviet-red outline-none"
                />
                <p className="text-[10px] text-slate-400">
                  Nhập số nguyên từ 0 đến 23 đại diện cho các khung giờ phát sóng Flash Sale hàng ngày.
                </p>
                {errors.timeSlotsText && (
                  <p className="text-xs text-red-600">{errors.timeSlotsText.message}</p>
                )}
              </div>

              <div className="flex items-center gap-2 md:col-span-2">
                <input
                  type="checkbox"
                  id="flashsale-isActive"
                  {...register('isActive')}
                  className="h-4 w-4 rounded border-slate-300 text-didongviet-red focus:ring-didongviet-red cursor-pointer"
                />
                <label
                  htmlFor="flashsale-isActive"
                  className="text-xs font-bold text-slate-700 dark:text-slate-300 cursor-pointer"
                >
                  Kích hoạt chiến dịch ngay lập tức
                </label>
              </div>
            </div>

            <FlashSaleProductPickerComponent />

            <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex gap-3 justify-end">
              <Button
                type="button"
                variant="outline"
                onClick={handleClose}
                className="rounded-xl border-slate-200 cursor-pointer py-5 px-4 font-semibold"
              >
                Hủy bỏ
              </Button>
              <Button
                type="submit"
                disabled={isPending}
                className="bg-didongviet-red hover:bg-didongviet-dark-red text-white rounded-xl cursor-pointer py-5 px-5 font-semibold shadow-md"
              >
                {isPending
                  ? 'Đang lưu...'
                  : editingFlashSale
                    ? 'Cập nhật'
                    : 'Tạo mới chiến dịch'}
              </Button>
            </div>
          </form>
        </FormProvider>
      </div>
    </div>
  );
}
