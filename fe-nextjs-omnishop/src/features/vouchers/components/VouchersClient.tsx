'use client';

import { useState } from 'react';
import { Copy, Clock, CheckCircle2, AlertCircle, Tag, Scissors } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { Voucher } from '@/types/voucher';

interface VouchersClientProps {
  vouchers: Voucher[];
}

const formatVND = (num: number) =>
  new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(num);

export default function VouchersClient({ vouchers }: VouchersClientProps) {
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  const handleCopy = (code: string) => {
    navigator.clipboard.writeText(code);
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(null), 2000);
  };

  if (vouchers.length === 0) {
    return (
      <div className='text-center py-20 bg-white rounded-2xl border border-slate-100 shadow-sm'>
        <AlertCircle size={48} className='mx-auto text-slate-300 mb-4' />
        <h2 className='text-base font-black text-slate-700 uppercase'>Hiện chưa có mã giảm giá nào</h2>
        <p className='text-xs text-slate-500 mt-2'>Vui lòng quay lại sau để cập nhật những ưu đãi mới nhất.</p>
      </div>
    );
  }

  return (
    <div className='grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5'>
      {vouchers.map((voucher) => {
        const isExpired = new Date(voucher.expiryDate) < new Date();
        const isCopied = copiedCode === voucher.code;
        const isPercent = voucher.discountType === 'percent' || voucher.discountType === 'percentage';
        const maxDisc = voucher.maxDiscountAmount ?? voucher.maxDiscount ?? 0;
        const minOrder = voucher.minOrderValue ?? voucher.minOrderAmount ?? 0;
        const discountVal = voucher.discountValue ?? 0;

        return (
          <div
            key={voucher._id}
            className={`relative flex bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden transition-all hover:shadow-md ${
              isExpired ? 'opacity-60 grayscale' : ''
            }`}
          >
            <div className='absolute -left-2 top-1/2 -translate-y-1/2 flex flex-col gap-1.5 h-full py-4 justify-between z-10'>
              {Array.from({ length: 8 }).map((_, i) => (
                <div key={i} className='w-4 h-4 bg-slate-50 rounded-full shadow-inner' />
              ))}
            </div>

            <div className='bg-gradient-to-br from-red-50 to-red-100 w-[120px] sm:w-[140px] flex flex-col items-center justify-center p-4 border-r border-dashed border-red-200 relative'>
              <Tag size={20} className='text-red-400 mb-2 opacity-50' />
              <span className='text-[10px] font-bold text-red-800 uppercase tracking-wider text-center'>
                Giảm
              </span>
              <span className='text-lg sm:text-xl font-black text-primary tracking-tighter my-1'>
                {isPercent ? `${discountVal}%` : formatVND(discountVal)}
              </span>
              {isPercent && maxDisc > 0 && (
                <span className='text-[9px] font-medium text-red-600 text-center leading-tight'>
                  Tối đa {formatVND(maxDisc)}
                </span>
              )}
              <Scissors size={14} className='absolute -right-2 top-1/2 -translate-y-1/2 text-red-200 bg-white' />
            </div>

            <div className='flex-1 p-4 flex flex-col justify-between'>
              <div className='space-y-1.5'>
                <div className='flex justify-between items-start'>
                  <h3 className='font-bold text-sm text-slate-800 line-clamp-2 pr-2'>
                    {voucher.description || `Mã giảm giá ${voucher.code}`}
                  </h3>
                  <span className='text-[10px] font-black text-slate-500 bg-slate-100 px-2 py-1 rounded tracking-wider mt-0.5'>
                    SL: {voucher.usageLimit - (voucher.usedCount || 0)}
                  </span>
                </div>
                <p className='text-[10px] font-medium text-slate-500'>
                  Đơn tối thiểu {formatVND(minOrder)}
                </p>
              </div>

              <div className='mt-4 flex items-end justify-between gap-2'>
                <div className='flex items-center gap-1.5 text-[9px] font-semibold text-slate-400'>
                  <Clock size={12} />
                  HSD: {new Date(voucher.expiryDate).toLocaleDateString('vi-VN')}
                </div>

                <Button
                  onClick={() => !isExpired && handleCopy(voucher.code)}
                  disabled={isExpired}
                  size='sm'
                  className={`h-8 px-4 text-[10px] font-bold uppercase tracking-wider rounded-lg border-none transition-all shadow-md ${
                    isCopied
                      ? 'bg-green-500 hover:bg-green-600 text-white shadow-green-200'
                      : 'bg-primary hover:bg-brand-primary-dark text-white shadow-red-200'
                  }`}
                >
                  {isCopied ? (
                    <span className='flex items-center gap-1'>
                      <CheckCircle2 size={12} /> Đã sao chép
                    </span>
                  ) : (
                    <span className='flex items-center gap-1'>
                      <Copy size={12} /> Lưu mã
                    </span>
                  )}
                </Button>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
