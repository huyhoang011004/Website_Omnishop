import { Suspense } from 'react';
import CheckoutPageClient from '@/features/checkout/components/CheckoutPageClient';

export default function CheckoutPage() {
  return (
    <Suspense
      fallback={
        <div className='min-h-screen bg-slate-50 flex flex-col items-center justify-center p-8'>
          <div className='h-12 w-12 animate-spin rounded-full border-3 border-primary border-t-transparent' />
          <p className='mt-3 text-xs font-medium text-slate-500 animate-pulse'>
            Đang chuẩn bị trang thanh toán...
          </p>
        </div>
      }
    >
      <CheckoutPageClient />
    </Suspense>
  );
}
