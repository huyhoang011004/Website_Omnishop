import { useEffect, useRef, useState } from 'react';
import { Calendar } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { getVnTodayStr, toVnDateInputValue } from '@/lib/vn-date';
import type { DateSelectionType, QuickRange } from '../analytics.types';
import { DatePresetButtonsComponent } from './DatePresetButtonsComponent';

export interface DateRangePickerProps {
  period: string;
  setPeriod: (period: string) => void;
  dateType: DateSelectionType;
  setDateType: (type: DateSelectionType) => void;
  quickRange: QuickRange;
  setQuickRange: (range: QuickRange) => void;
  customDate: string;
  setCustomDate: (date: string) => void;
  customMonth: number;
  setCustomMonth: (month: number) => void;
  customYear: number;
  setCustomYear: (year: number) => void;
}

function formatDisplayDate(yyyyMmDd: string): string {
  if (!yyyyMmDd) return 'Chọn ngày';
  const [y, m, d] = yyyyMmDd.split('-');
  if (!y || !m || !d) return yyyyMmDd;
  return `${d}-${m}-${y}`;
}

function getOffsetVnDateStr(daysOffset: number): string {
  const todayStr = getVnTodayStr();
  const [y, m, d] = todayStr.split('-').map(Number);
  return toVnDateInputValue(new Date(Date.UTC(y, m - 1, d + daysOffset)));
}

export function DateRangePickerComponent({
  period,
  setPeriod,
  dateType,
  setDateType,
  quickRange,
  setQuickRange,
  customDate,
  setCustomDate,
  customMonth,
  setCustomMonth,
  customYear,
  setCustomYear,
}: DateRangePickerProps) {
  const [open, setOpen] = useState(false);
  const [selectedMenu, setSelectedMenu] = useState<string>('today');
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleQuickRange = (range: QuickRange) => {
    setSelectedMenu(range);
    setDateType('preset');
    setQuickRange(range);
    if (range === 'today' || range === 'yesterday') setPeriod('day');
    else if (range === 'last7') setPeriod('week');
    else if (range === 'last30') setPeriod('month');
  };

  const handleGranularity = (gran: string) => {
    setSelectedMenu(gran);
    setDateType('custom');
    setQuickRange('custom');
    if (gran === 'day' || gran === 'week') {
      setPeriod(gran);
      if (!customDate) {
        setCustomDate(getVnTodayStr());
      }
      return;
    }
    setCustomDate('');
    if (gran === 'month' || gran === 'year') {
      setPeriod(gran);
    }
  };

  const getHeaderLabel = (): string => {
    if (dateType === 'custom') {
      if (customDate) return `Theo ngày ${formatDisplayDate(customDate)}`;
      if (customMonth && customYear) return `Theo tháng Tháng ${customMonth}/${customYear}`;
      return `Theo năm ${customYear}`;
    }
    if (period === 'day') {
      const targetStr =
        quickRange === 'yesterday' ? getOffsetVnDateStr(-1) : getVnTodayStr();
      return `Theo ngày ${formatDisplayDate(targetStr)}`;
    }
    if (period === 'week') return 'Theo tuần';
    if (period === 'month') return 'Theo tháng';
    if (period === 'year') return 'Theo năm';
    return 'Theo ngày';
  };

  const todayDisplay = formatDisplayDate(getVnTodayStr());
  const yesterdayDisplay = formatDisplayDate(getOffsetVnDateStr(-1));

  return (
    <div className="relative" ref={containerRef}>
      <Button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        variant="outline"
        size="sm"
        className="flex items-center gap-2 text-xs font-semibold border-slate-200 hover:border-didongviet-red/30 hover:text-didongviet-red px-3 py-2 cursor-pointer"
      >
        <Calendar size={16} className="text-slate-400" />
        <span className="text-slate-700">{getHeaderLabel()}</span>
      </Button>

      {open && (
        <div className="absolute top-full left-0 mt-1 z-50 bg-white border border-slate-200 rounded-xl shadow-xl min-w-[500px] overflow-hidden">
          <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100 bg-slate-50/50">
            <span className="text-xs font-bold text-slate-700">Khung Thời Gian</span>
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <span>{getHeaderLabel()}</span>
              <span className="text-[10px] text-slate-400">(GMT+07)</span>
            </div>
          </div>

          <div className="flex">
            <DatePresetButtonsComponent
              selectedMenu={selectedMenu}
              dateType={dateType}
              onSelectQuickRange={handleQuickRange}
              onSelectGranularity={handleGranularity}
            />

            <div className="flex-1 p-4">
              {dateType === 'custom' && selectedMenu === 'day' && (
                <div className="space-y-3">
                  <div className="text-lg font-bold text-didongviet-red">
                    {formatDisplayDate(customDate)}
                  </div>
                  <input
                    type="date"
                    value={customDate}
                    onChange={(e) => setCustomDate(e.target.value)}
                    className="w-full text-xs border border-slate-200 rounded-lg px-3 py-2 bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-didongviet-red"
                  />
                </div>
              )}

              {dateType === 'custom' && selectedMenu === 'month' && (
                <div className="space-y-3">
                  <div className="text-lg font-bold text-didongviet-red">
                    Tháng {customMonth}/{customYear}
                  </div>
                  <div className="flex gap-2">
                    <select
                      value={customMonth}
                      onChange={(e) => setCustomMonth(Number(e.target.value))}
                      className="flex-1 text-xs border border-slate-200 rounded-lg px-3 py-2 bg-white text-slate-700"
                    >
                      {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => (
                        <option key={m} value={m}>
                          Tháng {m}
                        </option>
                      ))}
                    </select>
                    <select
                      value={customYear}
                      onChange={(e) => setCustomYear(Number(e.target.value))}
                      className="flex-1 text-xs border border-slate-200 rounded-lg px-3 py-2 bg-white text-slate-700"
                    >
                      {Array.from({ length: 11 }, (_, i) => 2020 + i).map((y) => (
                        <option key={y} value={y}>
                          Năm {y}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              )}

              {dateType === 'custom' && selectedMenu === 'year' && (
                <div className="space-y-3">
                  <div className="text-lg font-bold text-didongviet-red">
                    Năm {customYear}
                  </div>
                  <select
                    value={customYear}
                    onChange={(e) => setCustomYear(Number(e.target.value))}
                    className="w-full text-xs border border-slate-200 rounded-lg px-3 py-2 bg-white text-slate-700"
                  >
                    {Array.from({ length: 11 }, (_, i) => 2020 + i).map((y) => (
                      <option key={y} value={y}>
                        Năm {y}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {dateType === 'custom' && selectedMenu === 'week' && (
                <div className="space-y-3">
                  <div className="text-lg font-bold text-didongviet-red">Chọn tuần</div>
                  <input
                    type="date"
                    value={customDate}
                    onChange={(e) => setCustomDate(e.target.value)}
                    className="w-full text-xs border border-slate-200 rounded-lg px-3 py-2 bg-white text-slate-700"
                  />
                  <p className="text-[10px] text-slate-400">
                    Chọn ngày bắt đầu tuần (Thứ 2)
                  </p>
                </div>
              )}

              {dateType === 'preset' && selectedMenu === 'today' && (
                <div className="space-y-2">
                  <div className="text-lg font-bold text-didongviet-red">{todayDisplay}</div>
                  <div className="text-[10px] text-slate-400">{todayDisplay}</div>
                </div>
              )}

              {dateType === 'preset' && selectedMenu === 'yesterday' && (
                <div className="space-y-2">
                  <div className="text-lg font-bold text-didongviet-red">{yesterdayDisplay}</div>
                  <div className="text-[10px] text-slate-400">
                    {yesterdayDisplay} - {todayDisplay}
                  </div>
                </div>
              )}

              {dateType === 'preset' &&
                (selectedMenu === 'last7' || selectedMenu === 'last30') && (
                  <div className="space-y-2">
                    <div className="text-lg font-bold text-didongviet-red">
                      {selectedMenu === 'last7' ? '7 ngày qua' : '30 ngày qua'}
                    </div>
                    <div className="text-[10px] text-slate-400">
                      {formatDisplayDate(
                        getOffsetVnDateStr(selectedMenu === 'last7' ? -6 : -29),
                      )}{' '}
                      - {todayDisplay}
                    </div>
                  </div>
                )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
