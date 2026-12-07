'use client';

import VoucherList, { type ApplicableVoucherItem } from './VoucherList';
import type { VoucherLike } from '@/features/cart/actions/cart-actions';

interface CartVoucherModalProps {
  open: boolean;
  applicableVouchers: ApplicableVoucherItem[];
  vouchers: VoucherLike[];
  bestVoucherCode: string | null;
  appliedVoucher: VoucherLike | null;
  loading: boolean;
  onClose: () => void;
  onApplyVoucher: (v: VoucherLike) => void;
  onManualApply: (code: string) => void;
}

export default function CartVoucherModal({
  open,
  applicableVouchers,
  vouchers,
  bestVoucherCode,
  appliedVoucher,
  loading,
  onClose,
  onApplyVoucher,
  onManualApply,
}: CartVoucherModalProps) {
  if (!open) return null;

  return (
    <div className='fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs animate-in fade-in duration-200'>
      <div className='bg-white rounded-2xl p-6 max-w-md w-full mx-4 shadow-xl border border-slate-100 flex flex-col max-h-[80vh] animate-in zoom-in-95 duration-200'>
        <div className='flex items-center justify-between border-b border-slate-100 pb-3 mb-4 flex-shrink-0'>
          <h3 className='text-sm font-black text-slate-800 uppercase tracking-tight'>
            Chọn mã giảm giá (Voucher)
          </h3>
          <button
            onClick={onClose}
            className='text-slate-400 hover:text-slate-600 text-lg font-bold p-1 bg-transparent border-none cursor-pointer'
          >
            ×
          </button>
        </div>

        <div className='flex-1 overflow-y-auto pr-1'>
          <VoucherList
            applicableVouchers={applicableVouchers}
            vouchers={vouchers}
            bestVoucherCode={bestVoucherCode}
            appliedVoucher={appliedVoucher}
            onApplyVoucher={onApplyVoucher}
            onManualApply={onManualApply}
            loading={loading}
          />
        </div>
      </div>
    </div>
  );
}
