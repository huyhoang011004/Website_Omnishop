'use client';

interface BrandFiltersProps {
  brandFilter: string;
  availableBrands: string[];
  onBrandChange: (brand: string) => void;
}

export default function BrandFilters({
  brandFilter,
  availableBrands,
  onBrandChange,
}: BrandFiltersProps) {

  return (
    <div className='bg-white rounded-2xl border border-slate-100 p-4 shadow-xs space-y-2.5'>
      <span className='text-[10px] font-black text-slate-400 uppercase tracking-widest block'>
        Lọc theo thương hiệu
      </span>
      <div className='flex gap-2 overflow-x-auto no-scrollbar pb-1'>
        <button
          onClick={() => onBrandChange('all')}
          className={`px-4 py-2 text-[11px] font-bold rounded-full border transition-all cursor-pointer whitespace-nowrap
            ${
              brandFilter === 'all'
                ? 'bg-red-50 border-primary text-primary shadow-xs shadow-red-100'
                : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100 hover:text-slate-800'
            }
          `}
        >
          Tất cả hãng
        </button>
        {availableBrands.map((b) => {
          const isSelected = brandFilter.toLowerCase() === b.toLowerCase();
          const displayLabel = b;

          return (
            <button
              key={b}
              onClick={() => onBrandChange(b)}
              className={`px-4 py-2 text-[11px] font-bold rounded-full border transition-all cursor-pointer whitespace-nowrap
                ${
                  isSelected
                    ? 'bg-red-50 border-primary text-primary shadow-xs shadow-red-100'
                    : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100 hover:text-slate-800'
                }
              `}
            >
              {displayLabel}
            </button>
          );
        })}
      </div>
    </div>
  );
}
