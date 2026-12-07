export type QuickRange = 'today' | 'yesterday' | 'last7' | 'last30' | 'custom';
export type DateSelectionType = 'preset' | 'custom';
export type AnalyticsSortBy = 'qty' | 'revenue' | 'profit';
export type AnalyticsMetricKey =
  | 'totalRevenue'
  | 'totalProfit'
  | 'totalOrders'
  | 'totalProductsSold'
  | 'avgOrderValue';

export interface AnalyticsOverview {
  totalRevenue: number;
  totalProfit: number;
  totalOrders: number;
  totalProductsSold: number;
  avgOrderValue: number;
}

export interface ChartDataPoint {
  label: string;
  date: string;
  totalRevenue: number;
  totalProfit: number;
  totalOrders: number;
  totalProductsSold: number;
  avgOrderValue: number;
}

export interface ChartDataResponse {
  chartData: ChartDataPoint[];
  granularity: string;
}

export interface BestSellingProductItem {
  _id?: string;
  productName?: string;
  name?: string;
  image?: string[];
  totalSold: number;
  totalRevenue: number;
  totalProfit: number;
}

export interface OrderStatusSummary {
  pending?: number;
  processing?: number;
  shipping?: number;
  delivered?: number;
  cancelled?: number;
  returned?: number;
  [statusLabel: string]: number | undefined;
}

export interface LowStockProductItem {
  _id?: string;
  productName?: string;
  name?: string;
  sku?: string;
  stock: number;
}

export interface OldStockProductItem {
  _id?: string;
  productName?: string;
  name?: string;
  daysInStock: number;
}

export interface BranchRankingItem {
  _id?: string;
  branchName?: string;
  name?: string;
  totalRevenue?: number;
  totalOrders?: number;
  totalProductsSold?: number;
  kpiPercent?: number;
}

export interface MetricConfigItem {
  label: string;
  color: string;
  unit: 'vnd' | 'number';
}

export interface ExportAnalyticsPayload {
  analyticsData: AnalyticsOverview | null;
  bestSellingProducts: BestSellingProductItem[];
  orderStatus: OrderStatusSummary | null;
  lowStockProducts: LowStockProductItem[];
  oldStockProducts: OldStockProductItem[];
  branchRanking: BranchRankingItem[];
  chartData?: ChartDataPoint[];
  branchName?: string;
  dateRange?: string;
}
