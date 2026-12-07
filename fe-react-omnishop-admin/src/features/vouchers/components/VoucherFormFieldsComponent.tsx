import { useFormContext } from 'react-hook-form';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import type { VoucherFormInput } from '../voucher.schema';
import { VoucherHssvTiersField } from './VoucherHssvTiersField';

interface VoucherFormFieldsComponentProps {
  showStatusSelect?: boolean;
}

export function VoucherFormFieldsComponent({
  showStatusSelect = false,
}: VoucherFormFieldsComponentProps) {
  const {
    register,
    watch,
    setValue,
    formState: { errors },
  } = useFormContext<VoucherFormInput>();

  const discountType = watch('discountType');
  const isHSSVOnly = watch('isHSSVOnly');
  const isActive = watch('isActive');

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      <div className="space-y-1.5">
        <Label className="text-xs font-bold text-slate-500 uppercase">
          Mã Voucher (In Hoa)
        </Label>
        <Input
          placeholder="VÍ DỤ: DDV500K"
          className="py-5 rounded-xl border-slate-200 text-sm font-mono uppercase"
          {...register('code')}
        />
        {errors.code && (
          <p className="text-xs text-red-500">{errors.code.message}</p>
        )}
      </div>

      <div className="space-y-1.5">
        <Label className="text-xs font-bold text-slate-500 uppercase">
          Loại ưu đãi
        </Label>
        <select
          className="w-full py-2.5 px-3 border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900 text-sm outline-none focus:border-didongviet-red"
          {...register('discountType')}
        >
          <option value="fixed">Giảm giá tiền cố định</option>
          <option value="percentage">Phần trăm hóa đơn</option>
          <option value="hssv_tiered">Ưu đãi thành viên phân tầng</option>
        </select>
      </div>

      <div className="space-y-1.5 md:col-span-2">
        <Label className="text-xs font-bold text-slate-500 uppercase">
          Mô tả nội dung
        </Label>
        <Input
          placeholder="Giảm ngay 500K cho toàn bộ iPhone..."
          className="py-5 rounded-xl border-slate-200 text-sm"
          {...register('description')}
        />
        {errors.description && (
          <p className="text-xs text-red-500">{errors.description.message}</p>
        )}
      </div>

      {discountType !== 'hssv_tiered' ? (
        <>
          <div className="space-y-1.5">
            <Label className="text-xs font-bold text-slate-500 uppercase">
              Mức giảm {discountType === 'percentage' ? '(%)' : '(VNĐ)'}
            </Label>
            <Input
              type="number"
              placeholder={discountType === 'percentage' ? '10' : '200000'}
              className="py-5 rounded-xl border-slate-200 text-sm"
              {...register('discountValue')}
            />
            {errors.discountValue && (
              <p className="text-xs text-red-500">
                {errors.discountValue.message}
              </p>
            )}
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs font-bold text-slate-500 uppercase">
              Giảm tối đa (Nếu là %)
            </Label>
            <Input
              type="number"
              placeholder="500000"
              className="py-5 rounded-xl border-slate-200 text-sm"
              {...register('maxDiscount')}
            />
            {errors.maxDiscount && (
              <p className="text-xs text-red-500">{errors.maxDiscount.message}</p>
            )}
          </div>
        </>
      ) : (
        <VoucherHssvTiersField />
      )}

      <div className="space-y-1.5">
        <Label className="text-xs font-bold text-slate-500 uppercase">
          Giá trị đơn tối thiểu (VNĐ)
        </Label>
        <Input
          type="number"
          className="py-5 rounded-xl border-slate-200 text-sm"
          {...register('minOrderAmount')}
        />
        {errors.minOrderAmount && (
          <p className="text-xs text-red-500">{errors.minOrderAmount.message}</p>
        )}
      </div>

      <div className="space-y-1.5">
        <Label className="text-xs font-bold text-slate-500 uppercase">
          Đối tượng áp dụng
        </Label>
        <select
          value={isHSSVOnly ? 'true' : 'false'}
          onChange={(e) => setValue('isHSSVOnly', e.target.value === 'true')}
          className="w-full py-2.5 px-3 border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900 text-sm outline-none focus:border-didongviet-red"
        >
          <option value="false">Tất cả khách hàng</option>
          <option value="true">Chỉ thành viên ưu đãi đã xác thực</option>
        </select>
      </div>

      <div className="space-y-1.5">
        <Label className="text-xs font-bold text-slate-500 uppercase">
          Tổng lượt phát hành
        </Label>
        <Input
          type="number"
          className="py-5 rounded-xl border-slate-200 text-sm"
          {...register('usageLimit')}
        />
        {errors.usageLimit && (
          <p className="text-xs text-red-500">{errors.usageLimit.message}</p>
        )}
      </div>

      <div className="space-y-1.5">
        <Label className="text-xs font-bold text-slate-500 uppercase">
          Lượt dùng / Khách hàng
        </Label>
        <Input
          type="number"
          className="py-5 rounded-xl border-slate-200 text-sm"
          {...register('maxUsagePerUser')}
        />
        {errors.maxUsagePerUser && (
          <p className="text-xs text-red-500">
            {errors.maxUsagePerUser.message}
          </p>
        )}
      </div>

      <div className="space-y-1.5">
        <Label className="text-xs font-bold text-slate-500 uppercase">
          Ngày bắt đầu
        </Label>
        <Input
          type="date"
          className="py-5 rounded-xl border-slate-200 text-sm"
          {...register('startDate')}
        />
        {errors.startDate && (
          <p className="text-xs text-red-500">{errors.startDate.message}</p>
        )}
      </div>

      <div className="space-y-1.5">
        <Label className="text-xs font-bold text-slate-500 uppercase">
          Ngày hết hạn
        </Label>
        <Input
          type="date"
          className="py-5 rounded-xl border-slate-200 text-sm"
          {...register('expiryDate')}
        />
        {errors.expiryDate && (
          <p className="text-xs text-red-500">{errors.expiryDate.message}</p>
        )}
      </div>

      {showStatusSelect && (
        <div className="space-y-1.5 md:col-span-2">
          <Label className="text-xs font-bold text-slate-500 uppercase">
            Trạng thái hoạt động
          </Label>
          <select
            value={isActive !== false ? 'true' : 'false'}
            onChange={(e) => setValue('isActive', e.target.value === 'true')}
            className="w-full py-2.5 px-3 border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900 text-sm outline-none focus:border-didongviet-red"
          >
            <option value="true">Đang kích hoạt</option>
            <option value="false">Tạm khóa</option>
          </select>
        </div>
      )}
    </div>
  );
}
