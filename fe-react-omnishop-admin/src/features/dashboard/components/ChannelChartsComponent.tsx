import {
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip as ChartTooltip,
} from 'recharts';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import type { ChartItem } from '../dashboard.types';

interface ChannelChartsComponentProps {
  channels: ChartItem[];
  stockStatus: ChartItem[];
}

export function ChannelChartsComponent({
  channels,
  stockStatus,
}: ChannelChartsComponentProps) {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <Card className="border-slate-200/50 shadow-xs rounded-2xl">
        <CardHeader>
          <CardTitle className="text-base font-bold text-slate-800 dark:text-white">
            Tỷ Lệ Đơn Hàng Theo Kênh
          </CardTitle>
          <CardDescription className="text-xs">
            Phân phối sản lượng đơn hàng trên toàn bộ điểm chạm độc lập
          </CardDescription>
        </CardHeader>
        <CardContent className="h-[260px] flex items-center justify-center">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={channels}
                cx="50%"
                cy="50%"
                innerRadius={60}
                outerRadius={85}
                paddingAngle={3}
                dataKey="value"
              >
                {channels.map((entry) => (
                  <Cell key={entry.name} fill={entry.color} />
                ))}
              </Pie>
              <ChartTooltip formatter={(value) => `${String(value)}%`} />
              <Legend
                layout="vertical"
                align="right"
                verticalAlign="middle"
                iconType="circle"
                wrapperStyle={{ fontSize: '11px' }}
              />
            </PieChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      <Card className="border-slate-200/50 shadow-xs rounded-2xl">
        <CardHeader>
          <CardTitle className="text-base font-bold text-slate-800 dark:text-white">
            Trạng Thái Kho Tổng
          </CardTitle>
          <CardDescription className="text-xs">
            Giám sát tỷ lệ SKU sẵn sàng đáp ứng vận chuyển và hàng lỗi hoàn trả
          </CardDescription>
        </CardHeader>
        <CardContent className="h-[260px] flex items-center justify-center">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={stockStatus}
                cx="50%"
                cy="50%"
                outerRadius={85}
                paddingAngle={2}
                dataKey="value"
              >
                {stockStatus.map((entry) => (
                  <Cell key={entry.name} fill={entry.color} />
                ))}
              </Pie>
              <ChartTooltip formatter={(value) => `${String(value)}%`} />
              <Legend
                layout="vertical"
                align="right"
                verticalAlign="middle"
                iconType="rect"
                wrapperStyle={{ fontSize: '11px' }}
              />
            </PieChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>
    </div>
  );
}
