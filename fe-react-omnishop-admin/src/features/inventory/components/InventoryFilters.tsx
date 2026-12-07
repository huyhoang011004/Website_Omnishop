import { ChevronDown, MapPin, Search, SlidersHorizontal, Tag } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import { CategorySelectDropdown } from '@/features/categories/components/CategorySelectDropdown';
import type { Branch, Category } from '@/types';
import type { StockFilterType } from '../inventory.types';

interface InventoryFiltersProps {
  searchQuery: string;
  setSearchQuery: (val: string) => void;
  selectedBranchFilter: string;
  setSelectedBranchFilter: (val: string) => void;
  isBranchLocked?: boolean;
  branches: Branch[];
  thresholdFilter: number | undefined;
  setThresholdFilter: (val: number | undefined) => void;
  currentThreshold: number;
  stockFilterType: StockFilterType;
  setStockFilterType: (val: StockFilterType) => void;
  categories: Category[];
  selectedCategoryFilter: string;
  setSelectedCategoryFilter: (val: string) => void;
}

const STOCK_TABS: Array<{ key: StockFilterType; label: string }> = [
  { key: 'all', label: 'Tất cả' },
  { key: 'low-stock', label: 'Sắp hết hàng' },
  { key: 'out-of-stock', label: 'Đã hết hàng' },
];

export function InventoryFilters({
  searchQuery,
  setSearchQuery,
  selectedBranchFilter,
  setSelectedBranchFilter,
  isBranchLocked = false,
  branches,
  thresholdFilter,
  setThresholdFilter,
  currentThreshold,
  stockFilterType,
  setStockFilterType,
  categories,
  selectedCategoryFilter,
  setSelectedCategoryFilter,
}: InventoryFiltersProps) {
  const selectedBranch = branches.find((b) => b._id === selectedBranchFilter);
  const selectedBranchName = selectedBranch ? selectedBranch.name : 'Tất cả chi nhánh';

  return (
    <div className="p-6 bg-white dark:bg-slate-900 border-b border-slate-100 dark:border-slate-800 flex flex-wrap items-center gap-3">
      <div className="flex bg-slate-100 dark:bg-slate-800 p-1 rounded-xl flex-shrink-0">
        {STOCK_TABS.map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setStockFilterType(tab.key)}
            className={`px-4 py-2 text-xs font-bold rounded-lg transition-all border-none cursor-pointer flex-shrink-0 ${
              stockFilterType === tab.key
                ? 'bg-white dark:bg-slate-900 text-didongviet-red shadow-sm'
                : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 bg-transparent'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="flex items-center gap-1.5 flex-shrink-0 w-full sm:w-auto">
        <Tag size={16} className="text-slate-400" />
        <CategorySelectDropdown
          categoriesData={categories}
          value={selectedCategoryFilter}
          onChange={setSelectedCategoryFilter}
          showSpecialOptions={false}
          emptyLabel="Tất cả danh mục"
          emptyValue=""
          size="sm"
        />
      </div>

      <div className="relative flex-1 min-w-[200px]">
        <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
        <Input
          type="text"
          placeholder="Tìm sản phẩm hoặc mã SKU..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="pl-10 pr-4 py-5 rounded-xl border-slate-200 dark:border-slate-800 w-full text-sm"
        />
      </div>

      <div className="flex items-center gap-1.5 flex-shrink-0">
        <MapPin size={16} className="text-slate-400" />
        <DropdownMenu>
          <DropdownMenuTrigger asChild disabled={isBranchLocked}>
            <Button
              type="button"
              variant="outline"
              disabled={isBranchLocked}
              className="h-10 text-xs md:text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-1.5 font-bold text-slate-600 dark:text-slate-300 cursor-pointer flex items-center gap-1.5 shadow-2xs"
            >
              <span>{selectedBranchName}</span>
              {!isBranchLocked && <ChevronDown size={14} className="text-slate-400" />}
            </Button>
          </DropdownMenuTrigger>
          {!isBranchLocked && (
            <DropdownMenuContent className="max-h-60 overflow-y-auto min-w-[200px] rounded-xl shadow-xl p-1.5 z-50">
              <DropdownMenuItem
                onClick={() => setSelectedBranchFilter('')}
                className="px-3.5 py-2.5 text-xs md:text-sm font-bold rounded-lg cursor-pointer"
              >
                Tất cả chi nhánh
              </DropdownMenuItem>
              {branches.map((branch) => (
                <DropdownMenuItem
                  key={branch._id}
                  onClick={() => setSelectedBranchFilter(branch._id)}
                  className="px-3.5 py-2.5 text-xs md:text-sm font-bold rounded-lg cursor-pointer"
                >
                  {branch.name}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          )}
        </DropdownMenu>
      </div>

      {stockFilterType === 'low-stock' && (
        <div className="flex items-center gap-1.5 border-l border-slate-200 dark:border-slate-800 pl-3.5 flex-shrink-0">
          <SlidersHorizontal size={16} className="text-slate-400" />
          <span className="text-xs font-bold text-slate-400 dark:text-slate-500 hidden sm:inline">
            Tồn kho &lt;=
          </span>
          <input
            type="number"
            min={0}
            max={500}
            value={thresholdFilter !== undefined ? thresholdFilter : currentThreshold}
            onChange={(e) => {
              const val = e.target.value;
              setThresholdFilter(val !== '' ? Number.parseInt(val, 10) : undefined);
            }}
            className="h-10 w-14 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-center font-extrabold text-didongviet-red focus:border-red-500 focus:outline-hidden text-xs md:text-sm"
            placeholder={String(currentThreshold)}
            title="Lọc các biến thể có lượng tồn kho nhỏ hơn hoặc bằng giá trị này"
          />
          <button
            type="button"
            onClick={() => setThresholdFilter(currentThreshold)}
            className="text-[10px] text-slate-400 dark:text-slate-500 hover:text-didongviet-red hover:underline font-bold cursor-pointer border-none bg-transparent"
            title="Đặt lại về ngưỡng hệ thống"
          >
            Mặc định
          </button>
        </div>
      )}
    </div>
  );
}
