import { Suspense } from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import TradeInClient from '@/features/home/components/trade-in/TradeInClient';
import { getHomeProducts, getHomeTradeInProducts } from '@/features/home/services/home.service';
import { getPublicSettings } from '@/features/settings/services/settings.service';

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getPublicSettings();
  return {
    title: `Thu cũ đổi mới | ${settings.storeName}`,
    description: `Chương trình Thu cũ đổi mới tại ${settings.storeName}: định giá nhanh, trợ giá lên đời hấp dẫn.`,
  };
}

async function TradeInServerContent() {
  const settings = await getPublicSettings();
  if (!settings.enableTradeIn) {
    notFound();
  }

  const tradeInProducts = await getHomeTradeInProducts();
  const initialProducts =
    tradeInProducts.length > 0
      ? tradeInProducts
      : (await getHomeProducts(100)).filter((p) => (p.tradeInBonus ?? 0) > 0);

  return <TradeInClient initialProducts={initialProducts} />;
}

export default function TradeInPage() {
  return (
    <Suspense
      fallback={
        <div className='min-h-screen bg-slate-50 flex flex-col items-center justify-center p-8'>
          <div className='h-12 w-12 animate-spin rounded-full border-3 border-primary border-t-transparent' />
          <p className='mt-3 text-xs font-medium text-slate-500'>Đang tải sản phẩm Thu cũ đổi mới...</p>
        </div>
      }
    >
      <TradeInServerContent />
    </Suspense>
  );
}
