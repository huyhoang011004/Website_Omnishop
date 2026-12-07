import { ShoppingBag } from 'lucide-react';
import { formatCurrencyVnd, resolveImageUrl } from '@/lib/utils';
import { type AdminOrderItem, getOrderItemVariantLabel } from '../order.types';

interface OrderItemsSectionComponentProps {
  items: AdminOrderItem[];
}

export function OrderItemsSectionComponent({ items }: OrderItemsSectionComponentProps) {
  return (
    <div className="space-y-3">
      <h4 className="text-xs font-black text-slate-800 dark:text-white uppercase flex items-center gap-1.5 border-b border-slate-100 dark:border-slate-800 pb-1.5">
        <ShoppingBag size={14} className="text-didongviet-red" />
        Sản phẩm mua ({items.length})
      </h4>
      <div className="divide-y divide-slate-100 dark:divide-slate-800 border border-slate-100 dark:border-slate-800 rounded-xl overflow-hidden bg-white dark:bg-slate-950/20 shadow-2xs">
        {items.map((item, idx) => (
          <div
            key={item._id || `${String(item.product)}-${idx}`}
            className="flex gap-3.5 p-3.5 items-center hover:bg-slate-50/50 dark:hover:bg-slate-800/20 transition-colors"
          >
            <div className="h-12 w-12 rounded-xl border border-slate-100 dark:border-slate-800 flex items-center justify-center p-1 bg-white shrink-0">
              <img
                src={resolveImageUrl(item.image) || '/auth-image.webp'}
                alt={item.name}
                className="h-full w-full object-contain"
                referrerPolicy="no-referrer"
              />
            </div>
            <div className="flex-1 min-w-0">
              <h5 className="text-xs font-bold text-slate-800 dark:text-white leading-snug line-clamp-1">
                {item.name}
              </h5>
              <span className="text-[9px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wide block mt-0.5">
                {getOrderItemVariantLabel(item, true)}
              </span>
              <div className="flex justify-between items-center mt-1 text-[10px] font-bold">
                <span className="text-slate-400 dark:text-slate-500">Số lượng: {item.qty} máy</span>
                <span className="font-mono text-slate-700 dark:text-slate-300">
                  {formatCurrencyVnd(item.price)}
                </span>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
