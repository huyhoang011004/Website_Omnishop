import {
  AlertTriangle,
  ShoppingBag,
  TrendingDown,
  TrendingUp,
  Users,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { formatCurrencyVnd } from '@/lib/utils';
import type { KpiStats } from '../dashboard.types';

interface KpiCardsComponentProps {
  kpis: KpiStats;
}

export function KpiCardsComponent({ kpis }: KpiCardsComponentProps) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
      <Card className="border-slate-200/50 shadow-xs rounded-2xl">
        <CardHeader className="flex flex-row items-center justify-between pb-2">
          <CardTitle className="text-xs font-bold text-slate-400 uppercase tracking-wider">
            Đơn Hàng Mới (Hôm Nay)
          </CardTitle>
          <div className="p-2 bg-rose-50 text-didongviet-red rounded-xl">
            <ShoppingBag size={16} />
          </div>
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-black text-slate-800 dark:text-white">
            {kpis.newOrdersToday} đơn
          </div>
          <p
            className={`text-xs font-bold mt-1.5 flex items-center gap-1 ${
              kpis.orderGrowthRate >= 0 ? 'text-emerald-600' : 'text-rose-600'
            }`}
          >
            {kpis.orderGrowthRate >= 0 ? (
              <TrendingUp size={14} />
            ) : (
              <TrendingDown size={14} />
            )}
            {kpis.orderGrowthRate >= 0
              ? `+${kpis.orderGrowthRate}%`
              : `${kpis.orderGrowthRate}%`}
            <span className="text-slate-400 font-normal">so với hôm qua</span>
          </p>
        </CardContent>
      </Card>

      <Card className="border-slate-200/50 shadow-xs rounded-2xl">
        <CardHeader className="flex flex-row items-center justify-between pb-2">
          <CardTitle className="text-xs font-bold text-slate-400 uppercase tracking-wider">
            Doanh Thu Real-time
          </CardTitle>
          <div className="p-2 bg-blue-50 text-blue-500 rounded-xl">
            <TrendingUp size={16} />
          </div>
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-black text-slate-800 dark:text-white">
            {formatCurrencyVnd(kpis.realtimeRevenue)}
          </div>
          <p className="text-xs text-slate-400 mt-1.5">
            Tiến độ mục tiêu ngày đạt{' '}
            <span className="font-bold text-slate-700 dark:text-slate-200">
              {kpis.targetProgress}%
            </span>
          </p>
        </CardContent>
      </Card>

      <Card className="border-slate-200/50 shadow-xs rounded-2xl">
        <CardHeader className="flex flex-row items-center justify-between pb-2">
          <CardTitle className="text-xs font-bold text-slate-400 uppercase tracking-wider">
            Tỷ Lệ Hủy Đơn
          </CardTitle>
          <div className="p-2 bg-amber-50 text-amber-500 rounded-xl">
            <AlertTriangle size={16} />
          </div>
        </CardHeader>
        <CardContent>
          <div
            className={`text-2xl font-black ${
              kpis.cancellationRate > 5 ? 'text-red-600' : 'text-amber-600'
            }`}
          >
            {kpis.cancellationRate}%
          </div>
          <p className="text-xs text-slate-400 mt-1.5 flex items-center gap-1">
            Ngưỡng kiểm soát an toàn toàn hệ thống (&lt;5%)
          </p>
        </CardContent>
      </Card>

      <Card className="border-slate-200/50 shadow-xs rounded-2xl">
        <CardHeader className="flex flex-row items-center justify-between pb-2">
          <CardTitle className="text-xs font-bold text-slate-400 uppercase tracking-wider">
            Hiệu Suất Voucher
          </CardTitle>
          <div className="p-2 bg-purple-50 text-purple-500 rounded-xl">
            <Users size={16} />
          </div>
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-black text-slate-800 dark:text-white">
            {kpis.voucherScans.toLocaleString('vi-VN')} lượt
          </div>
          <p className="text-xs text-slate-400 mt-1.5">
            Mã hot nhất:{' '}
            <span className="font-bold text-purple-600">
              {kpis.topVoucherCode}
            </span>
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
