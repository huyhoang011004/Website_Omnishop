import {
  Building2,
  CalendarDays,
  FileDown,
  FileSpreadsheet,
} from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { BestSellingProductsComponent } from './components/BestSellingProductsComponent';
import { BusinessChartsComponent } from './components/BusinessChartsComponent';
import { DateRangePickerComponent } from './components/DateRangePickerComponent';
import { OrderStockGridComponent } from './components/OrderStockGridComponent';
import { StatsCardsComponent } from './components/StatsCardsComponent';
import { METRIC_CONFIG, useAnalytics } from './hooks/useAnalytics';
import { exportAnalyticsToExcel } from './utils/export-excel.helper';
import { exportAnalyticsToPDF } from './utils/export-pdf.helper';

export function AnalyticsPage() {
  const {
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
    branchId,
    setBranchId,
    isBranchLocked,
    multiBranchEnabled,
    sortBy,
    setSortBy,
    startDate,
    endDate,
    branches,
    analyticsData,
    bestSellingProducts,
    chartData,
    orderStatus,
    lowStockProducts,
    oldStockProducts,
    branchRanking,
    visibleMetrics,
    toggleMetric,
    loading,
    refetch,
  } = useAnalytics();

  const branchName = branches.find((b) => b._id === branchId)?.name || 'Tất cả';
  const dateRange = `${startDate || 'N/A'} - ${endDate || 'N/A'}`;

  const handleExportExcel = () => {
    exportAnalyticsToExcel({
      analyticsData,
      bestSellingProducts,
      orderStatus,
      lowStockProducts,
      oldStockProducts,
      branchRanking,
      chartData,
      branchName,
      dateRange,
    });
    toast.success('Đã xuất báo cáo Excel thành công!');
  };

  const handleExportPdf = async () => {
    try {
      await exportAnalyticsToPDF({
        analyticsData,
        bestSellingProducts,
        orderStatus,
        lowStockProducts,
        oldStockProducts,
        branchRanking,
        branchName,
        dateRange,
      });
      toast.success('Đã xuất báo cáo PDF thành công!');
    } catch {
      toast.error('Không thể xuất báo cáo PDF. Vui lòng thử lại.');
    }
  };

  return (
    <div className="space-y-6 relative">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-200/50 pb-5">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-800 tracking-tight dark:text-white">
            Doanh thu & Phân tích
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Phân tích hiệu suất bán hàng của toàn hệ thống
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            type="button"
            onClick={handleExportExcel}
            variant="outline"
            size="sm"
            className="text-xs font-semibold cursor-pointer hover:text-emerald-600 hover:bg-emerald-50 border-emerald-200"
            disabled={loading}
          >
            <FileSpreadsheet size={14} className="mr-1.5" />
            Xuất Excel
          </Button>
          <Button
            type="button"
            onClick={() => void handleExportPdf()}
            variant="outline"
            size="sm"
            className="text-xs font-semibold cursor-pointer hover:text-didongviet-red hover:bg-red-50 border-red-200"
            disabled={loading}
          >
            <FileDown size={14} className="mr-1.5" />
            Xuất PDF
          </Button>
        </div>
      </div>

      <Card className="border-slate-200/50 shadow-sm rounded-2xl overflow-visible z-20 relative">
        <CardContent className="p-4">
          <div className="flex flex-wrap items-center gap-4">
            <CalendarDays size={16} className="text-slate-400" />
            <span className="text-xs text-slate-400 font-semibold">Khung thời gian:</span>
            <DateRangePickerComponent
              period={period}
              setPeriod={setPeriod}
              dateType={dateType}
              setDateType={setDateType}
              quickRange={quickRange}
              setQuickRange={setQuickRange}
              customDate={customDate}
              setCustomDate={setCustomDate}
              customMonth={customMonth}
              setCustomMonth={setCustomMonth}
              customYear={customYear}
              setCustomYear={setCustomYear}
            />

            {multiBranchEnabled && (
              <div className="flex items-center gap-2">
                <Building2 size={16} className="text-slate-400" />
                <span className="text-xs text-slate-400 font-semibold">Chi nhánh:</span>
                <select
                  value={branchId}
                  onChange={(e) => setBranchId(e.target.value)}
                  disabled={isBranchLocked}
                  className="text-xs font-semibold border border-slate-200 rounded-lg px-3 py-2 bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-didongviet-red cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  <option value="">Tất cả chi nhánh</option>
                  {branches.map((branch) => (
                    <option key={branch._id} value={branch._id}>
                      {branch.name}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <Button
              type="button"
              onClick={refetch}
              variant="outline"
              size="sm"
              className="text-xs font-semibold cursor-pointer hover:text-didongviet-red"
            >
              Làm mới
            </Button>
          </div>
        </CardContent>
      </Card>

      <StatsCardsComponent
        analyticsData={analyticsData}
        visibleMetrics={visibleMetrics}
        toggleMetric={toggleMetric}
        loading={loading}
      />

      <Card className="border-slate-200/50 shadow-sm rounded-2xl">
        <CardHeader>
          <CardTitle className="text-sm font-bold text-slate-800 dark:text-white">
            Biểu đồ
          </CardTitle>
          <p className="text-[10px] text-slate-400">
            Click vào các thẻ phía trên để ẩn/hiện từng đường
          </p>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex items-center justify-center h-[350px]">
              <div className="h-8 w-8 animate-spin rounded-full border-4 border-didongviet-red border-t-transparent" />
            </div>
          ) : (
            <BusinessChartsComponent
              chartData={chartData}
              visibleMetrics={visibleMetrics}
              metricConfig={METRIC_CONFIG}
            />
          )}
        </CardContent>
      </Card>

      <OrderStockGridComponent
        orderStatus={orderStatus}
        lowStockProducts={lowStockProducts}
        oldStockProducts={oldStockProducts}
        branchRanking={branchRanking}
        loading={loading}
      />

      <BestSellingProductsComponent
        products={bestSellingProducts}
        totalRevenue={analyticsData?.totalRevenue ?? 0}
        sortBy={sortBy}
        onSortChange={setSortBy}
        loading={loading}
      />
    </div>
  );
}
