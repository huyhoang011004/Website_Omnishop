import { RotateCcw } from 'lucide-react';
import { resolveImageUrl } from '@/lib/utils';
import type { AdminOrder } from '../order.types';

interface OrderReturnEvidenceComponentProps {
  order: AdminOrder;
}

export function OrderReturnEvidenceComponent({ order }: OrderReturnEvidenceComponentProps) {
  if (order.orderStatus !== 'Trả hàng/Hoàn tiền' && !order.returnCode) {
    return null;
  }

  const images = order.returnImages ?? [];

  return (
    <div className="space-y-2.5 bg-orange-50/50 dark:bg-orange-950/20 rounded-xl p-4 border border-orange-200 dark:border-orange-900/50 text-orange-700 dark:text-orange-300">
      <h4 className="text-xs font-black uppercase flex items-center gap-1.5 border-b border-orange-200/70 dark:border-orange-900/40 pb-1.5">
        <RotateCcw size={13} />
        Thông tin hoàn trả / Hoàn tiền
      </h4>

      <div className="space-y-1 text-[11px] font-semibold">
        {order.returnCode && (
          <div className="flex justify-between">
            <span>Mã phiếu hoàn trả:</span>
            <span className="font-mono font-bold">{order.returnCode}</span>
          </div>
        )}
        {order.returnReason && (
          <div className="flex justify-between gap-4">
            <span>Lý do hoàn trả:</span>
            <span className="text-right">{order.returnReason}</span>
          </div>
        )}
        {order.returnStatus && (
          <div className="flex justify-between">
            <span>Trạng thái xử lý hoàn:</span>
            <span className="font-black uppercase">{order.returnStatus}</span>
          </div>
        )}
        {order.returnNote && (
          <div className="flex justify-between gap-4">
            <span>Ghi chú:</span>
            <span className="text-right">{order.returnNote}</span>
          </div>
        )}
      </div>

      {images.length > 0 && (
        <div className="pt-2 border-t border-orange-200/60 dark:border-orange-900/40">
          <p className="text-[10px] font-bold uppercase mb-2">Hình ảnh minh chứng:</p>
          <div className="grid grid-cols-4 gap-2">
            {images.map((src, idx) => (
              <a
                key={`${src}-${idx}`}
                href={resolveImageUrl(src)}
                target="_blank"
                rel="noreferrer"
                className="aspect-square rounded-lg overflow-hidden border border-orange-200 dark:border-orange-800 bg-white block"
              >
                <img
                  src={resolveImageUrl(src)}
                  alt={`Minh chứng hoàn trả ${idx + 1}`}
                  className="h-full w-full object-cover"
                />
              </a>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
