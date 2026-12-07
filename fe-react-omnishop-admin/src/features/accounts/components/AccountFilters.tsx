import { Search } from 'lucide-react';
import { Input } from '@/components/ui/input';
import type { AccountFilterStatus } from '../accounts.types';

interface AccountFiltersProps {
  usersFilter: AccountFilterStatus;
  setUsersFilter: (filter: AccountFilterStatus) => void;
  usersSearch: string;
  setUsersSearch: (search: string) => void;
  setUsersPage: (page: number) => void;
  usersTotalCount: number;
}

const FILTER_TABS: ReadonlyArray<{ key: AccountFilterStatus; label: string }> = [
  { key: 'all', label: 'Tất cả' },
  { key: 'active', label: 'Hoạt động' },
  { key: 'deleted', label: 'Bị tạm khóa' },
];

export function AccountFilters({
  usersFilter,
  setUsersFilter,
  usersSearch,
  setUsersSearch,
  setUsersPage,
  usersTotalCount,
}: AccountFiltersProps) {
  return (
    <div className="p-6 bg-white dark:bg-slate-900 border-b border-slate-100 dark:border-slate-800 flex flex-col md:flex-row gap-4 items-center justify-between">
      <div className="flex flex-wrap gap-1.5 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl w-full md:w-auto overflow-x-auto">
        {FILTER_TABS.map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => {
              setUsersFilter(tab.key);
              setUsersPage(1);
            }}
            className={`flex-shrink-0 px-4 py-2 text-xs font-bold rounded-lg transition-all border-none cursor-pointer ${
              usersFilter === tab.key
                ? 'bg-white dark:bg-slate-900 text-didongviet-red shadow-xs'
                : 'text-slate-500 hover:text-slate-700 bg-transparent'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="flex items-center gap-4 w-full md:w-auto justify-between md:justify-end">
        <div className="relative w-full md:w-64">
          <Search
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
            size={16}
          />
          <Input
            placeholder="Tìm theo tên, email..."
            value={usersSearch}
            onChange={(e) => {
              setUsersSearch(e.target.value);
              setUsersPage(1);
            }}
            className="pl-10 pr-4 py-5 rounded-xl border-slate-200 w-full text-sm"
          />
        </div>
        <span className="text-xs text-slate-400 font-semibold whitespace-nowrap hidden sm:inline">
          Tổng: {usersTotalCount} thành viên
        </span>
      </div>
    </div>
  );
}
