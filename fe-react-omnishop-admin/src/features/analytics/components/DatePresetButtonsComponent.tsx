import { ChevronRight } from 'lucide-react';
import type { DateSelectionType, QuickRange } from '../analytics.types';

const QUICK_RANGES: Array<{ id: QuickRange; label: string }> = [
  { id: 'today', label: 'Hôm nay' },
  { id: 'yesterday', label: 'Hôm qua' },
  { id: 'last7', label: 'Trong 7 ngày qua' },
  { id: 'last30', label: 'Trong 30 ngày qua' },
];

const GRANULARITIES: Array<{ id: string; label: string }> = [
  { id: 'day', label: 'Theo ngày' },
  { id: 'week', label: 'Theo tuần' },
  { id: 'month', label: 'Theo tháng' },
  { id: 'year', label: 'Theo năm' },
];

interface DatePresetButtonsComponentProps {
  selectedMenu: string;
  dateType: DateSelectionType;
  onSelectQuickRange: (range: QuickRange) => void;
  onSelectGranularity: (granularity: string) => void;
}

export function DatePresetButtonsComponent({
  selectedMenu,
  dateType,
  onSelectQuickRange,
  onSelectGranularity,
}: DatePresetButtonsComponentProps) {
  return (
    <div className="w-[180px] border-r border-slate-100 p-2 space-y-1">
      <div className="text-[10px] font-bold text-slate-400 uppercase px-2 py-1">
        Mốc thời gian
      </div>
      {QUICK_RANGES.map((item) => (
        <button
          key={item.id}
          type="button"
          onClick={() => onSelectQuickRange(item.id)}
          className={`w-full text-left px-3 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
            selectedMenu === item.id && dateType === 'preset'
              ? 'bg-red-50 text-didongviet-red'
              : 'text-slate-700 hover:bg-slate-100'
          }`}
        >
          {item.label}
        </button>
      ))}

      <div className="border-t border-slate-100 my-1" />

      <div className="text-[10px] font-bold text-slate-400 uppercase px-2 py-1">
        Theo chu kỳ
      </div>
      {GRANULARITIES.map((item) => (
        <button
          key={item.id}
          type="button"
          onClick={() => onSelectGranularity(item.id)}
          className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
            selectedMenu === item.id && dateType === 'custom'
              ? 'bg-red-50 text-didongviet-red'
              : 'text-slate-700 hover:bg-slate-100'
          }`}
        >
          <span>{item.label}</span>
          <ChevronRight size={14} className="text-slate-300" />
        </button>
      ))}
    </div>
  );
}
