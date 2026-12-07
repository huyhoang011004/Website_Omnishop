'use client';

import type { Product } from '@/types/product';
import { getProductSpecsList } from '@/features/products/utils/variant-attributes';

interface ProductSpecsProps {
  product: Product;
}

export default function ProductSpecs({ product }: ProductSpecsProps) {
  const rows = getProductSpecsList(product);

  return (
    <div className='lg:col-span-5 bg-white rounded-2xl p-5 border border-slate-100 shadow-xs space-y-3'>
      <div className='flex items-center gap-2 border-b border-slate-100 pb-3'>
        <div className='h-1 w-3.5 bg-blue-500 rounded-full' />
        <h3 className='text-xs font-black text-slate-800 uppercase tracking-tight'>
          Thông số sản phẩm
        </h3>
      </div>

      {rows.length === 0 ? (
        <p className='text-xs text-slate-400 italic py-4 text-center'>
          Chưa có thông số chi tiết cho sản phẩm này.
        </p>
      ) : (
        <div className='overflow-hidden rounded-lg border border-slate-100 text-[11px]'>
          <table className='w-full border-collapse'>
            <tbody>
              {rows.map((row, idx) => (
                <tr
                  key={`${row.label}-${idx}`}
                  className={`${idx % 2 === 0 ? 'bg-slate-50/50' : ''} hover:bg-slate-50 transition-colors`}
                >
                  <td className='py-2.5 px-3 font-bold text-gray-500 w-1/3 border-b border-slate-100'>
                    {row.label}
                  </td>
                  <td className='py-2.5 px-3 font-semibold text-slate-800 border-b border-slate-100'>
                    {row.value}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
