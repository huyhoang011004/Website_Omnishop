import { useQuery } from '@tanstack/react-query';
import { AlertCircle, Building2, Loader2 } from 'lucide-react';
import { useBranchScope } from '@/contexts/branch-scope';
import { extractErrorMessage } from '@/lib/error-handler';
import { ChannelChartsComponent } from './components/ChannelChartsComponent';
import { KpiCardsComponent } from './components/KpiCardsComponent';
import { LeaderboardsComponent } from './components/LeaderboardsComponent';
import { RealtimeFeedComponent } from './components/RealtimeFeedComponent';
import { dashboardService } from './dashboard.service';

export function DashboardPage() {
  const { activeBranchId, activeBranchName } = useBranchScope();

  const { data, isLoading, isError, error } = useQuery({
    queryKey: ['dashboard-overview', activeBranchId],
    queryFn: () => dashboardService.getOverview(activeBranchId),
    refetchInterval: 10000,
  });

  if (isLoading && !data) {
    return (
      <div className="flex flex-col items-center justify-center p-20 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/50 shadow-xs h-[500px]">
        <Loader2 className="h-10 w-10 animate-spin text-didongviet-red" />
        <span className="text-sm text-slate-400 mt-4 font-medium">
          Đang nạp luồng dữ liệu vận hành thời gian thực...
        </span>
      </div>
    );
  }

  if (isError || !data) {
    return (
      <div className="p-6 bg-red-50 border border-red-200 rounded-xl flex items-center gap-3 text-red-800">
        <AlertCircle className="text-red-600 shrink-0" />
        <div>
          <h3 className="font-bold text-sm">Lỗi đồng bộ trung tâm vận hành</h3>
          <p className="text-xs mt-0.5">
            {extractErrorMessage(
              error,
              'Dữ liệu không phản hồi. Vui lòng kiểm tra lại API Service.',
            )}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 relative pb-10">
      {activeBranchId && (
        <div className="flex items-center gap-2.5 px-4 py-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold">
          <Building2 size={15} className="text-didongviet-red shrink-0" />
          <span>
            Đang xem dữ liệu theo phạm vi chi nhánh:{' '}
            <strong className="font-bold">
              {activeBranchName || activeBranchId}
            </strong>
          </span>
        </div>
      )}

      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-200/50 pb-5">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-800 tracking-tight dark:text-white flex items-center gap-2">
            Bảng Điều Phối Vận Hành
            <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-red-100 text-didongviet-red animate-pulse">
              Live API
            </span>
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Trung tâm giám sát tốc độ xử lý, cảnh báo kho bãi và dòng chảy Omnichannel thời gian thực.
          </p>
        </div>
      </div>

      <KpiCardsComponent kpis={data.kpis} />

      <ChannelChartsComponent
        channels={data.channels}
        stockStatus={data.stockStatus}
      />

      <RealtimeFeedComponent logs={data.logs} />

      <LeaderboardsComponent
        topSales={data.topSales}
        topBranches={data.topBranches}
      />
    </div>
  );
}
