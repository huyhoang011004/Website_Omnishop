import { Search, Tag } from 'lucide-react';
import { Input } from '@/components/ui/input';
import type { Category } from '@/types';
import { CategorySelectDropdown } from './CategorySelectDropdown';

interface CategoryFiltersProps {
  categoriesData: Category[];
  parentFilter: string;
  setParentFilter: (filter: string) => void;
  categorySearch: string;
  setCategorySearch: (search: string) => void;
  filteredCount: number;
  totalCount: number;
}

export function CategoryFilters({
  categoriesData,
  parentFilter,
  setParentFilter,
  categorySearch,
  setCategorySearch,
  filteredCount,
  totalCount,
}: CategoryFiltersProps) {
  return (
    <div className="p-6 bg-white dark:bg-slate-900 border-b border-slate-100 dark:border-slate-800 flex flex-col md:flex-row gap-4 items-center justify-between">
      <div className="flex items-center gap-1.5 flex-shrink-0 w-full md:w-auto">
        <Tag size={16} className="text-slate-400" />
        <div className="w-full md:w-72">
          <CategorySelectDropdown
            categoriesData={categoriesData}
            value={parentFilter}
            onChange={setParentFilter}
            showSpecialOptions
            emptyLabel="Tất cả danh mục ngành hàng"
            emptyValue="all"
            size="sm"
          />
        </div>
      </div>

      <div className="flex items-center gap-4 w-full md:w-auto justify-between md:justify-end">
        <div className="relative w-full md:w-64">
          <Search
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
            size={16}
          />
          <Input
            placeholder="Tìm kiếm danh mục..."
            value={categorySearch}
            onChange={(e) => setCategorySearch(e.target.value)}
            className="pl-10 pr-4 py-5 rounded-xl border-slate-200 w-full text-sm"
          />
        </div>
        <span className="text-xs text-slate-400 font-semibold whitespace-nowrap hidden sm:inline">
          Đang hiển thị: {filteredCount} / {totalCount} danh mục
        </span>
      </div>
    </div>
  );
}
