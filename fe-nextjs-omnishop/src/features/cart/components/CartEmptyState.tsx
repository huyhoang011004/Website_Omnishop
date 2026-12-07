import Link from 'next/link';
import { ShoppingBag, ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';

export default function CartEmptyState() {
  return (
    <div className='bg-white rounded-2xl border border-slate-100 shadow-xs p-12 text-center'>
      <div className='h-20 w-20 rounded-full bg-slate-100 text-slate-300 flex items-center justify-center mx-auto mb-4'>
        <ShoppingBag size={36} />
      </div>
      <h2 className='text-sm font-black text-slate-800 uppercase mb-1'>Giỏ hàng trống</h2>
      <p className='text-[10px] text-slate-400 max-w-xs mx-auto mb-5 leading-relaxed'>
        Hiện tại bạn chưa chọn bất kỳ sản phẩm nào. Hãy quay lại cửa hàng để thêm những sản phẩm yêu thích vào giỏ hàng nhé!
      </p>
      <Button asChild className='bg-primary hover:bg-red-700 text-white py-2.5 px-6 text-xs font-bold rounded-xl border-none shadow-sm cursor-pointer'>
        <Link href='/' className='flex items-center gap-1.5'>
          <span>Khám phá sản phẩm</span>
          <ArrowRight size={12} />
        </Link>
      </Button>
    </div>
  );
}
