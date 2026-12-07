import { Suspense } from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { Ticket, ChevronRight } from 'lucide-react';
import VouchersClient from '@/features/vouchers/components/VouchersClient';
import { getPublicVouchers } from '@/features/vouchers/services/voucher.service';

export const metadata: Metadata = {
  title: 'Tổng hợp Voucher & Mã giảm giá | OmniShop',
  description:
    'Lưu ngay các mã giảm giá, ưu đãi độc quyền tại OmniShop để mua sắm điện thoại, laptop, phụ kiện tiết kiệm hơn.',
};

async function VouchersServerContent() {
  const vouchers = await getPublicVouchers();
  return <VouchersClient vouchers={vouchers} />;
}

export default function VouchersPage() {
  return (
    <div className='min-h-screen bg-slate-50 font-sans text-slate-700 pb-12'>
      <nav className='bg-white border-b border-slate-100 py-2.5'>
        <div className='max-w-6xl mx-auto px-4 flex items-center gap-1.5 text-[10px] text-gray-400 font-semibold'>
          <Link href='/' className='hover:text-primary transition-colors'>
            Trang chủ
          </Link>
          <ChevronRight size={10} />
          <span className='text-slate-800 font-bold'>Tổng hợp Voucher</span>
        </div>
      </nav>

      <div className='max-w-6xl mx-auto px-4 py-8'>
        <div className='flex items-center gap-3 mb-8'>
          <div className='h-10 w-10 bg-primary text-white rounded-xl flex items-center justify-center shadow-md shadow-red-200'>
            <Ticket size={20} />
          </div>
          <div>
            <h1 className='text-xl sm:text-2xl font-black text-slate-800 uppercase tracking-tight'>
              Mã giảm giá hot nhất
            </h1>
            <p className='text-xs text-slate-500 font-medium mt-1'>
              Lưu ngay mã ưu đãi để mua sắm tiết kiệm hơn tại OmniShop
            </p>
          </div>
        </div>

        <Suspense
          fallback={
            <div className='grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 animate-pulse'>
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className='h-36 bg-slate-200 rounded-2xl' />
              ))}
            </div>
          }
        >
          <VouchersServerContent />
        </Suspense>
      </div>
    </div>
  );
}
