import * as XLSX from 'xlsx-js-style';
import { formatCurrencyVnd } from '@/lib/utils';
import { getVnTodayStr } from '@/lib/vn-date';
import type { ExportAnalyticsPayload } from '../analytics.types';

const HEADER_STYLE = {
  font: { bold: true, sz: 11, name: 'Arial', color: { rgb: 'FFFFFF' } },
  border: {
    top: { style: 'thin' },
    bottom: { style: 'thin' },
    left: { style: 'thin' },
    right: { style: 'thin' },
  },
  fill: { fgColor: { rgb: 'DC2626' } },
  alignment: { horizontal: 'center', vertical: 'center', wrapText: true },
};

const CELL_STYLE = {
  font: { sz: 10, name: 'Arial' },
  border: {
    top: { style: 'thin' },
    bottom: { style: 'thin' },
    left: { style: 'thin' },
    right: { style: 'thin' },
  },
};

const TITLE_STYLE = { font: { bold: true, sz: 14, name: 'Arial' } };
const SUBTITLE_STYLE = {
  font: { sz: 10, name: 'Arial', italic: true, color: { rgb: '666666' } },
};

function createStyledSheet(
  headers: string[],
  rows: string[][],
  colWidths: Array<{ wch: number }>,
): XLSX.WorkSheet {
  const ws = XLSX.utils.aoa_to_sheet([headers, ...rows]);

  headers.forEach((_, c) => {
    const ref = XLSX.utils.encode_cell({ r: 0, c });
    const cell = ws[ref] as XLSX.CellObject | undefined;
    if (cell) cell.s = HEADER_STYLE;
  });

  rows.forEach((_, r) => {
    headers.forEach((_, c) => {
      const ref = XLSX.utils.encode_cell({ r: r + 1, c });
      const cell = ws[ref] as XLSX.CellObject | undefined;
      if (cell) cell.s = CELL_STYLE;
    });
  });

  ws['!cols'] = colWidths;
  return ws;
}

export function exportAnalyticsToExcel(data: ExportAnalyticsPayload): void {
  const wb = XLSX.utils.book_new();

  const summaryHeaders = ['Chỉ số', 'Giá trị'];
  const summaryRows = [
    ['Tổng doanh thu', formatCurrencyVnd(data.analyticsData?.totalRevenue ?? 0)],
    ['Tổng lợi nhuận', formatCurrencyVnd(data.analyticsData?.totalProfit ?? 0)],
    ['Tổng đơn hàng', String(data.analyticsData?.totalOrders ?? 0)],
    ['Sản phẩm bán ra', String(data.analyticsData?.totalProductsSold ?? 0)],
    ['Giá trị đơn hàng TB', formatCurrencyVnd(data.analyticsData?.avgOrderValue ?? 0)],
  ];
  const wsSummary = XLSX.utils.aoa_to_sheet([
    ['BÁO CÁO DOANH THU & PHÂN TÍCH'],
    [`Chi nhánh: ${data.branchName || 'Tất cả'}    |    Thời gian: ${data.dateRange || 'N/A'}`],
    [],
    summaryHeaders,
    ...summaryRows,
  ]);

  const cellA1 = wsSummary['A1'] as XLSX.CellObject | undefined;
  const cellA2 = wsSummary['A2'] as XLSX.CellObject | undefined;
  if (cellA1) cellA1.s = TITLE_STYLE;
  if (cellA2) cellA2.s = SUBTITLE_STYLE;

  summaryHeaders.forEach((_, c) => {
    const ref = XLSX.utils.encode_cell({ r: 3, c });
    const cell = wsSummary[ref] as XLSX.CellObject | undefined;
    if (cell) cell.s = HEADER_STYLE;
  });
  summaryRows.forEach((_, r) => {
    summaryHeaders.forEach((_, c) => {
      const ref = XLSX.utils.encode_cell({ r: r + 4, c });
      const cell = wsSummary[ref] as XLSX.CellObject | undefined;
      if (cell) cell.s = CELL_STYLE;
    });
  });
  wsSummary['!cols'] = [{ wch: 25 }, { wch: 30 }];

  XLSX.utils.book_append_sheet(wb, wsSummary, 'Tổng quan');

  if (data.chartData && data.chartData.length > 0) {
    const timeHeaders = ['Thời gian', 'Doanh thu', 'Lợi nhuận', 'Đơn hàng', 'SP bán ra', 'Giá trị ĐH TB'];
    const timeRows = data.chartData.map((point) => [
      point.label || '',
      formatCurrencyVnd(point.totalRevenue ?? 0),
      formatCurrencyVnd(point.totalProfit ?? 0),
      String(point.totalOrders ?? 0),
      String(point.totalProductsSold ?? 0),
      formatCurrencyVnd(point.avgOrderValue ?? 0),
    ]);
    const wsTime = createStyledSheet(timeHeaders, timeRows, [
      { wch: 18 }, { wch: 20 }, { wch: 20 }, { wch: 12 }, { wch: 12 }, { wch: 20 },
    ]);
    XLSX.utils.book_append_sheet(wb, wsTime, 'Phân tích theo thời gian');
  }

  if (data.bestSellingProducts.length > 0) {
    const headers = ['STT', 'Sản phẩm', 'Đã bán', 'Doanh thu', 'Lợi nhuận'];
    const rows = data.bestSellingProducts.map((p, i) => [
      String(i + 1),
      p.productName || p.name || '',
      String(p.totalSold ?? 0),
      formatCurrencyVnd(p.totalRevenue ?? 0),
      formatCurrencyVnd(p.totalProfit ?? 0),
    ]);
    const ws = createStyledSheet(headers, rows, [
      { wch: 6 }, { wch: 40 }, { wch: 10 }, { wch: 20 }, { wch: 20 },
    ]);
    XLSX.utils.book_append_sheet(wb, ws, 'SP bán chạy');
  }

  if (data.orderStatus) {
    const os = data.orderStatus;
    const rows = [
      ['Chờ xác nhận', String(os.pending ?? os['Chờ xác nhận'] ?? 0)],
      ['Chờ lấy hàng', String(os.processing ?? os['Chờ lấy hàng'] ?? 0)],
      ['Đang giao', String(os.shipping ?? os['Đang giao'] ?? 0)],
      ['Đã giao', String(os.delivered ?? os['Đã giao'] ?? 0)],
      ['Đã hủy', String(os.cancelled ?? os['Đã hủy'] ?? 0)],
      ['Trả hàng', String(os.returned ?? os['Trả hàng/Hoàn tiền'] ?? 0)],
    ];
    const ws = createStyledSheet(['Trạng thái', 'Số lượng'], rows, [{ wch: 20 }, { wch: 12 }]);
    XLSX.utils.book_append_sheet(wb, ws, 'Trạng thái đơn');
  }

  if (data.lowStockProducts.length > 0) {
    const rows = data.lowStockProducts.map((p) => [
      p.productName || p.name || '',
      p.sku || '',
      String(p.stock ?? 0),
    ]);
    const ws = createStyledSheet(['Sản phẩm', 'SKU', 'Tồn kho'], rows, [
      { wch: 40 }, { wch: 20 }, { wch: 10 },
    ]);
    XLSX.utils.book_append_sheet(wb, ws, 'Tồn kho thấp');
  }

  if (data.branchRanking.length > 0) {
    const rows = data.branchRanking.map((b, i) => [
      String(i + 1),
      b.branchName || b.name || '',
      formatCurrencyVnd(b.totalRevenue ?? 0),
      String(b.totalOrders ?? 0),
      String(b.totalProductsSold ?? 0),
    ]);
    const ws = createStyledSheet(
      ['STT', 'Chi nhánh', 'Doanh thu', 'Đơn hàng', 'SP bán ra'],
      rows,
      [{ wch: 6 }, { wch: 30 }, { wch: 20 }, { wch: 12 }, { wch: 12 }],
    );
    XLSX.utils.book_append_sheet(wb, ws, 'Xếp hạng CN');
  }

  XLSX.writeFile(wb, `BaoCao_DoanhThu_${getVnTodayStr()}.xlsx`);
}
