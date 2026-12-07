import { Award, MapPin, Package, Zap } from 'lucide-react';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { formatCurrencyVnd, resolveImageUrl } from '@/lib/utils';
import type {
  BranchSpeedLeaderboard,
  TopProductRevenue,
} from '../dashboard.types';

interface LeaderboardsComponentProps {
  topSales: TopProductRevenue[];
  topBranches: BranchSpeedLeaderboard[];
}

export function LeaderboardsComponent({
  topSales,
  topBranches,
}: LeaderboardsComponentProps) {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <Card className="border-slate-200/50 shadow-xs rounded-2xl">
        <CardHeader>
          <CardTitle className="text-base font-bold text-slate-800 dark:text-white flex items-center gap-2">
            <Award size={18} className="text-amber-500" />
            Top Sản Phẩm Có Doanh Thu Cao Nhất Tháng
          </CardTitle>
          <CardDescription className="text-xs">
            Xếp hạng các mặt hàng chủ lực đóng góp tỷ trọng doanh thu lớn nhất trong kỳ
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {topSales.map((product) => {
              const thumbUrl = resolveImageUrl(product.images?.[0]);
              return (
                <div
                  key={product.rank}
                  className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800/60 pb-3 last:border-none last:pb-0"
                >
                  <div className="flex items-center gap-3">
                    <div
                      className={`h-6 w-6 font-black text-xs flex items-center justify-center rounded-full ${
                        product.rank === 1
                          ? 'bg-amber-100 text-amber-700'
                          : product.rank === 2
                            ? 'bg-slate-100 text-slate-700'
                            : 'bg-orange-100 text-orange-700'
                      }`}
                    >
                      {product.rank}
                    </div>
                    <div className="h-12 w-12 rounded-lg bg-slate-100 overflow-hidden flex items-center justify-center border border-slate-200">
                      {thumbUrl ? (
                        <img
                          src={thumbUrl}
                          alt={product.name}
                          className="h-12 w-12 rounded-lg object-cover"
                        />
                      ) : (
                        <Package size={14} className="text-slate-400" />
                      )}
                    </div>
                    <div>
                      <h4 className="font-bold text-xs text-slate-800 dark:text-white">
                        {product.name}
                      </h4>
                      <p className="text-[10px] text-slate-400">
                        {product.category}
                      </p>
                    </div>
                  </div>
                  <span className="text-xs font-black text-slate-800 dark:text-slate-200">
                    {formatCurrencyVnd(product.revenue)}
                  </span>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      <Card className="border-slate-200/50 shadow-xs rounded-2xl">
        <CardHeader>
          <CardTitle className="text-base font-bold text-slate-800 dark:text-white flex items-center gap-2">
            <Zap size={16} className="text-didongviet-red" />
            Chi Nhánh Xử Lý Đơn Siêu Tốc
          </CardTitle>
          <CardDescription className="text-xs">
            Đo lường thời gian trung bình từ lúc khách đặt đến khi giao shipper
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {topBranches.map((branch) => (
              <div
                key={branch.rank}
                className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800/60 pb-3 last:border-none last:pb-0"
              >
                <div className="flex items-center gap-3">
                  <div className="h-5 w-5 font-bold text-xs flex items-center justify-center bg-slate-50 rounded-md text-slate-400">
                    {branch.rank}
                  </div>
                  <div className="p-1.5 bg-red-50 text-didongviet-red rounded-lg">
                    <MapPin size={14} />
                  </div>
                  <div>
                    <h4 className="font-bold text-xs text-slate-800 dark:text-white">
                      {branch.name}
                    </h4>
                  </div>
                </div>
                <div className="text-right">
                  <span className="text-xs font-mono font-black text-emerald-600 block">
                    {branch.time}
                  </span>
                  <span className="text-[9px] bg-emerald-50 text-emerald-600 px-1 py-0.5 rounded font-bold uppercase tracking-wide">
                    {branch.status}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
