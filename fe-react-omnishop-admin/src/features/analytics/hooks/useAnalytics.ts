import { useCallback, useEffect, useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { toast } from 'sonner';
import { useBranchScope } from '@/contexts/branch-scope';
import { useAdminAuthStore } from '@/features/auth/auth.store';
import { branchesService } from '@/features/branches/branches.service';
import { extractErrorMessage } from '@/lib/error-handler';
import { getVnTodayStr, toVnDateInputValue } from '@/lib/vn-date';
import { analyticsService } from '../analytics.service';
import type {
  AnalyticsMetricKey,
  AnalyticsSortBy,
  DateSelectionType,
  MetricConfigItem,
  QuickRange,
} from '../analytics.types';

function addDaysToDateStr(baseDateStr: string, offsetDays: number): string {
  const [y, m, d] = baseDateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + offsetDays));
  return toVnDateInputValue(dt);
}

function getMonthRange(year: number, month: number) {
  const mm = String(month).padStart(2, '0');
  const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate();
  return {
    startDate: `${year}-${mm}-01`,
    endDate: `${year}-${mm}-${String(lastDay).padStart(2, '0')}`,
  };
}

export const SORT_BY_OPTIONS: Array<{ value: AnalyticsSortBy; label: string }> = [
  { value: 'qty', label: 'Số lượng' },
  { value: 'revenue', label: 'Doanh thu' },
  { value: 'profit', label: 'Lợi nhuận' },
];

export const METRIC_CONFIG: Record<AnalyticsMetricKey, MetricConfigItem> = {
  totalRevenue: { label: 'Doanh thu', color: '#2563eb', unit: 'vnd' },
  totalProfit: { label: 'Lợi nhuận', color: '#10b981', unit: 'vnd' },
  totalOrders: { label: 'Đơn hàng', color: '#f59e0b', unit: 'number' },
  totalProductsSold: { label: 'SP bán ra', color: '#ef4444', unit: 'number' },
  avgOrderValue: { label: 'Giá trị TB', color: '#8b5cf6', unit: 'vnd' },
};

export type AnalyticsPeriod = 'day' | 'week' | 'month' | 'year';

export function useAnalytics() {
  const userRole = useAdminAuthStore((s) => s.user?.role);
  const isAdmin = userRole === 'admin';
  const { activeBranchId, isBranchLocked, multiBranchEnabled } = useBranchScope();
  const [period, setPeriod] = useState<string>('day');
  const [dateType, setDateType] = useState<DateSelectionType>('preset');
  const [quickRange, setQuickRange] = useState<QuickRange>('today');
  const [customDate, setCustomDate] = useState('');
  const [customYear, setCustomYear] = useState(() => Number(getVnTodayStr().slice(0, 4)));
  const [customMonth, setCustomMonth] = useState(() => Number(getVnTodayStr().slice(5, 7)));
  const [selectedBranchId, setSelectedBranchId] = useState('');
  const [sortBy, setSortBy] = useState<AnalyticsSortBy>('qty');
  const [visibleMetrics, setVisibleMetrics] = useState<AnalyticsMetricKey[]>([
    'totalRevenue',
    'totalProfit',
    'totalOrders',
    'totalProductsSold',
    'avgOrderValue',
  ]);

  const effectiveBranchId = isBranchLocked
    ? activeBranchId ?? ''
    : selectedBranchId || activeBranchId || '';

  const actualPeriod = useMemo<AnalyticsPeriod>(() => {
    if (dateType === 'custom') {
      if (period === 'week' && customDate) return 'week';
      if (customDate) return 'day';
      if (period === 'month' || (period !== 'year' && customMonth && customYear)) return 'month';
      return 'year';
    }
    if (quickRange === 'last7') return 'week';
    if (quickRange === 'last30') return 'month';
    return 'day';
  }, [dateType, period, quickRange, customDate, customMonth, customYear]);

  const { startDate, endDate } = useMemo(() => {
    if (dateType === 'custom') {
      if (actualPeriod === 'week' && customDate) {
        return { startDate: customDate, endDate: addDaysToDateStr(customDate, 6) };
      }
      if (customDate) return { startDate: customDate, endDate: customDate };
      if (actualPeriod === 'month' && customMonth && customYear) {
        return getMonthRange(customYear, customMonth);
      }
      return { startDate: `${customYear}-01-01`, endDate: `${customYear}-12-31` };
    }
    const todayStr = getVnTodayStr();
    switch (quickRange) {
      case 'yesterday': {
        const y = addDaysToDateStr(todayStr, -1);
        return { startDate: y, endDate: y };
      }
      case 'last7':
        return { startDate: addDaysToDateStr(todayStr, -6), endDate: todayStr };
      case 'last30':
        return { startDate: addDaysToDateStr(todayStr, -29), endDate: todayStr };
      case 'today':
      default:
        return { startDate: todayStr, endDate: todayStr };
    }
  }, [dateType, actualPeriod, quickRange, customDate, customMonth, customYear]);

  const branchesQuery = useQuery({
    queryKey: ['admin', 'branches'],
    queryFn: branchesService.getAll,
    enabled: multiBranchEnabled,
    staleTime: 5 * 60 * 1000,
  });

  const analyticsQuery = useQuery({
    queryKey: [
      'admin',
      'analytics',
      actualPeriod,
      effectiveBranchId,
      sortBy,
      startDate,
      endDate,
    ],
    queryFn: async () => {
      const commonParams = {
        period: actualPeriod,
        branchId: effectiveBranchId || undefined,
        startDate: startDate || undefined,
        endDate: endDate || undefined,
      };
      const [
        analyticsData,
        bestSellingProducts,
        chartRes,
        orderStatus,
        lowStockProducts,
        oldStockProducts,
        branchRanking,
      ] = await Promise.all([
        analyticsService.getOverview(commonParams),
        analyticsService.getBestSellingProducts({ ...commonParams, limit: 10, sortBy }),
        analyticsService.getChartData(commonParams),
        analyticsService.getOrderStatusSummary(effectiveBranchId || undefined),
        analyticsService.getLowStockProducts(5, 5, effectiveBranchId || undefined),
        analyticsService.getOldStockProducts(60, 5, effectiveBranchId || undefined),
        isAdmin
          ? analyticsService.getBranchRanking({
              period: actualPeriod,
              limit: 10,
              startDate: startDate || undefined,
              endDate: endDate || undefined,
            })
          : Promise.resolve([]),
      ]);
      return {
        analyticsData,
        bestSellingProducts,
        chartData: chartRes.chartData,
        chartGranularity: chartRes.granularity,
        orderStatus,
        lowStockProducts,
        oldStockProducts,
        branchRanking,
      };
    },
  });

  useEffect(() => {
    if (analyticsQuery.isError) {
      toast.error(extractErrorMessage(analyticsQuery.error, 'Không thể tải dữ liệu phân tích'));
    }
  }, [analyticsQuery.isError, analyticsQuery.error]);

  const toggleMetric = useCallback((metric: AnalyticsMetricKey) => {
    setVisibleMetrics((prev) =>
      prev.includes(metric) ? prev.filter((m) => m !== metric) : [...prev, metric],
    );
  }, []);

  return {
    period: actualPeriod,
    setPeriod,
    dateType,
    setDateType,
    quickRange,
    setQuickRange,
    customDate,
    setCustomDate,
    customYear,
    setCustomYear,
    customMonth,
    setCustomMonth,
    branchId: effectiveBranchId,
    setBranchId: setSelectedBranchId,
    isBranchLocked,
    multiBranchEnabled,
    sortBy,
    setSortBy,
    startDate,
    endDate,
    branches: branchesQuery.data ?? [],
    analyticsData: analyticsQuery.data?.analyticsData ?? null,
    bestSellingProducts: analyticsQuery.data?.bestSellingProducts ?? [],
    chartData: analyticsQuery.data?.chartData ?? [],
    orderStatus: analyticsQuery.data?.orderStatus ?? null,
    lowStockProducts: analyticsQuery.data?.lowStockProducts ?? [],
    oldStockProducts: analyticsQuery.data?.oldStockProducts ?? [],
    branchRanking: analyticsQuery.data?.branchRanking ?? [],
    visibleMetrics,
    toggleMetric,
    loading: analyticsQuery.isLoading || analyticsQuery.isFetching,
    refetch: () => void analyticsQuery.refetch(),
  };
}
