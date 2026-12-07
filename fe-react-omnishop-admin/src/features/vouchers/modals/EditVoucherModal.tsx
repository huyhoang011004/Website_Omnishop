import { useEffect } from 'react';
import { FormProvider, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { toVnDateInputValue } from '@/lib/vn-date';
import { VoucherFormFieldsComponent } from '../components/VoucherFormFieldsComponent';
import {
  type VoucherFormInput,
  type VoucherFormValues,
  voucherSchema,
} from '../voucher.schema';
import type { Voucher } from '../voucher.types';

interface EditVoucherModalProps {
  voucher: Voucher | null;
  onClose: () => void;
  onSubmit: (id: string, values: VoucherFormValues) => Promise<unknown>;
  isPending: boolean;
}

export function EditVoucherModal({
  voucher,
  onClose,
  onSubmit,
  isPending,
}: EditVoucherModalProps) {
  const methods = useForm<VoucherFormInput, unknown, VoucherFormValues>({
    resolver: zodResolver(voucherSchema),
    defaultValues: {
      code: '',
      description: '',
      discountType: 'fixed',
      discountValue: 0,
      maxDiscount: 0,
      minOrderAmount: 0,
      isHSSVOnly: false,
      hssvTiers: [{ minOrderValue: 0, discountAmount: 0 }],
      usageLimit: 100,
      maxUsagePerUser: 1,
      startDate: '',
      expiryDate: '',
      isActive: true,
    },
  });

  useEffect(() => {
    if (!voucher) return;
    const normalizedType =
      voucher.discountType === 'percentage' ||
      voucher.discountType === 'hssv_tiered'
        ? voucher.discountType
        : 'fixed';

    methods.reset({
      code: voucher.code,
      description: voucher.description ?? '',
      discountType: normalizedType,
      discountValue: voucher.discountValue ?? 0,
      maxDiscount: voucher.maxDiscount ?? 0,
      minOrderAmount: voucher.minOrderAmount ?? 0,
      isHSSVOnly: Boolean(voucher.isHSSVOnly),
      hssvTiers:
        voucher.hssvTiers && voucher.hssvTiers.length > 0
          ? voucher.hssvTiers
          : [{ minOrderValue: 0, discountAmount: 0 }],
      usageLimit: voucher.usageLimit,
      maxUsagePerUser: voucher.maxUsagePerUser ?? 1,
      startDate: toVnDateInputValue(voucher.startDate),
      expiryDate: toVnDateInputValue(voucher.expiryDate),
      isActive: voucher.isActive !== false,
    });
  }, [voucher, methods]);

  if (!voucher) return null;

  const handleFormSubmit = async (values: VoucherFormValues) => {
    try {
      await onSubmit(voucher._id, values);
    } catch {
      // Lỗi đã được xử lý qua toast trong mutation onError
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/40 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-2xl w-full shadow-2xl border border-slate-100 dark:border-slate-800 overflow-hidden flex flex-col max-h-[90vh]">
        <div className="p-6 border-b border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 flex items-center justify-between">
          <h3 className="font-extrabold text-slate-900 dark:text-white text-base">
            Chỉnh sửa Voucher {voucher.code}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 cursor-pointer p-1"
            aria-label="Đóng"
          >
            <X size={18} />
          </button>
        </div>

        <FormProvider {...methods}>
          <form
            onSubmit={methods.handleSubmit(handleFormSubmit)}
            className="p-6 space-y-4 overflow-y-auto flex-1 text-sm"
          >
            <VoucherFormFieldsComponent showStatusSelect />

            <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex gap-3 justify-end">
              <Button
                type="button"
                variant="outline"
                onClick={onClose}
                className="rounded-xl border-slate-200 cursor-pointer py-5 px-4 font-semibold"
              >
                Hủy bỏ
              </Button>
              <Button
                type="submit"
                disabled={isPending}
                className="bg-didongviet-red hover:bg-didongviet-dark-red text-white rounded-xl cursor-pointer py-5 px-4 font-semibold shadow-md"
              >
                {isPending ? 'Đang lưu...' : 'Lưu thay đổi'}
              </Button>
            </div>
          </form>
        </FormProvider>
      </div>
    </div>
  );
}
