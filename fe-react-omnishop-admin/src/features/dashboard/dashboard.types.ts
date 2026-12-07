export interface KpiStats {
  newOrdersToday: number;
  orderGrowthRate: number;
  realtimeRevenue: number;
  targetProgress: number;
  cancellationRate: number;
  cancellationGrowthRate: number;
  voucherScans: number;
  topVoucherCode: string;
}

export interface ChartItem {
  name: string;
  value: number;
  color: string;
}

export interface RealtimeLog {
  id: string | number;
  type: 'order' | 'alert_stock' | 'alert_voucher';
  time: string;
  text: string;
  value: string;
}

export interface TopProductRevenue {
  rank: number;
  name: string;
  category: string;
  revenue: number;
  images?: string[];
}

export interface BranchSpeedLeaderboard {
  rank: number;
  name: string;
  time: string;
  status: string;
}

export interface DashboardData {
  kpis: KpiStats;
  channels: ChartItem[];
  stockStatus: ChartItem[];
  logs: RealtimeLog[];
  topSales: TopProductRevenue[];
  topBranches: BranchSpeedLeaderboard[];
}
