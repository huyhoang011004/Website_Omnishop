import { FormProvider, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { VoucherFormFieldsComponent } from '../components/VoucherFormFieldsComponent';
import {
  type VoucherFormInput,
  type VoucherFormValues,
  voucherSchema,
} from '../voucher.schema';

interface CreateVoucherModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (values: VoucherFormValues) => Promise<unknown>;
  isPending: boolean;
}

export function CreateVoucherModal({
  isOpen,
  onClose,
  onSubmit,
  isPending,
}: CreateVoucherModalProps) {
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

  if (!isOpen) return null;

  const handleClose = () => {
    methods.reset();
    onClose();
  };

  const handleFormSubmit = async (values: VoucherFormValues) => {
    try {
      await onSubmit(values);
      methods.reset();
    } catch {
      // Lỗi đã được xử lý qua toast trong mutation onError
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/40 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-2xl w-full shadow-2xl border border-slate-100 dark:border-slate-800 overflow-hidden flex flex-col max-h-[90vh]">
        <div className="p-6 border-b border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 flex items-center justify-between">
          <h3 className="font-extrabold text-slate-900 dark:text-white text-base">
            Phát hành mã voucher mới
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
            onSubmit={methods.handleSubmit(handleFormSubmit)}
            className="p-6 space-y-4 overflow-y-auto flex-1 text-sm"
          >
            <VoucherFormFieldsComponent />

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
                className="bg-didongviet-red hover:bg-didongviet-dark-red text-white rounded-xl cursor-pointer py-5 px-4 font-semibold shadow-md"
              >
                {isPending ? 'Đang tạo...' : 'Kích hoạt'}
              </Button>
            </div>
          </form>
        </FormProvider>
      </div>
    </div>
  );
}
