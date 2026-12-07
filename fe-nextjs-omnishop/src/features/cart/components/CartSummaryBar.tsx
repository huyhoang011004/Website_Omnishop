'use client';

import { Ticket, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { VoucherLike } from '@/features/cart/actions/cart-actions';

interface CartSummaryBarProps {
  totalItemsCount: number;
  selectedCount: number;
  isAllSelected: boolean;
  hasAnyValidItem: boolean;
  finalPrice: number;
  discountAmount: number;
  appliedVoucher: VoucherLike | null;
  bestVoucherCode: string | null;
  onSelectAll: () => void;
  onRequestRemoveSelected: () => void;
  onClearVoucher: () => void;
  onOpenVoucherModal: () => void;
  onCheckout: () => void;
}

const formatVND = (num: number) =>
  new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(num);

export default function CartSummaryBar({
  totalItemsCount,
  selectedCount,
  isAllSelected,
  hasAnyValidItem,
  finalPrice,
  discountAmount,
  appliedVoucher,
  bestVoucherCode,
  onSelectAll,
  onRequestRemoveSelected,
  onClearVoucher,
  onOpenVoucherModal,
  onCheckout,
}: CartSummaryBarProps) {
  return (
    <>
      <div className='bg-white rounded-2xl border border-slate-100 shadow-2xs p-4 flex items-center justify-between'>
        <div className='flex items-center gap-2'>
          <Ticket size={16} className='text-primary' />
          <span className='text-xs font-bold text-slate-800'>Mã giảm giá (Voucher)</span>
        </div>
        <div className='flex items-center gap-3'>
          {appliedVoucher ? (
            <span className='bg-green-50 text-green-700 text-[10px] font-bold px-2.5 py-1 rounded-full border border-green-200 flex items-center gap-1'>
              <span>Đã áp dụng: {appliedVoucher.code}</span>
              <button
                onClick={onClearVoucher}
                className='text-green-500 hover:text-green-700 font-black ml-1 text-xs'
              >
                ×
              </button>
            </span>
          ) : bestVoucherCode ? (
            <span className='text-[10px] text-primary bg-red-50 px-2 py-0.5 rounded font-bold animate-pulse'>
              Có mã tốt nhất cho bạn!
            </span>
          ) : null}
          <button
            onClick={onOpenVoucherModal}
            className='text-xs font-extrabold text-blue-600 hover:text-blue-800 hover:underline cursor-pointer bg-transparent border-none'
          >
            {appliedVoucher ? 'Thay đổi mã' : 'Chọn hoặc nhập mã'}
          </button>
        </div>
      </div>

      <div className='sticky bottom-0 z-30 bg-white border border-slate-100 shadow-lg rounded-2xl py-3 px-6 flex flex-col sm:flex-row items-center justify-between gap-4'>
        <div className='flex items-center gap-6 w-full sm:w-auto justify-between sm:justify-start'>
          <label
            className={`flex items-center gap-2 text-xs font-semibold text-slate-700 select-none ${
              !hasAnyValidItem ? 'opacity-50' : 'cursor-pointer'
            }`}
          >
            <input
              type='checkbox'
              checked={isAllSelected}
              disabled={!hasAnyValidItem}
              onChange={onSelectAll}
              className={`rounded border-slate-300 text-primary focus:ring-primary w-4.5 h-4.5 ${
                hasAnyValidItem ? 'cursor-pointer' : 'cursor-not-allowed'
              }`}
            />
            <span>Chọn Tất Cả ({totalItemsCount})</span>
          </label>
          <button
            onClick={onRequestRemoveSelected}
            className='text-xs font-semibold text-slate-500 hover:text-primary transition-colors flex items-center gap-1 cursor-pointer bg-transparent border-none'
          >
            <Trash2 size={13} />
            <span>Xóa đã chọn</span>
          </button>
        </div>

        <div className='flex items-center justify-between sm:justify-end gap-6 w-full sm:w-auto'>
          <div className='text-right'>
            <div className='text-xs text-slate-500 font-medium flex items-center gap-1.5 justify-end'>
              <span>Tổng thanh toán ({selectedCount} sản phẩm):</span>
              <span className='text-lg font-black text-primary font-mono'>
                {formatVND(finalPrice)}
              </span>
            </div>
            {discountAmount > 0 && (
              <div className='text-[10px] text-green-600 font-bold'>
                Đã tiết kiệm: {formatVND(discountAmount)}
              </div>
            )}
          </div>

          <Button
            onClick={onCheckout}
            className='bg-primary hover:bg-red-700 text-white font-black px-8 py-5 text-xs rounded-xl shadow-md cursor-pointer transition-transform hover:scale-[1.01] h-11 flex items-center justify-center'
          >
            Mua Hàng
          </Button>
        </div>
      </div>
    </>
  );
}
