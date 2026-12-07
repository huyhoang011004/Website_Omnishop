import { formatCurrencyVnd } from '@/lib/utils';
import { formatVnDate, getVnTodayStr } from '@/lib/vn-date';
import type { ExportAnalyticsPayload } from '../analytics.types';

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export async function exportAnalyticsToPDF(data: ExportAnalyticsPayload): Promise<void> {
  if (typeof window === 'undefined') return;
  const mod = await import('html2pdf.js');
  const html2pdf = mod.default;
  if (!html2pdf) return;

  const container = document.createElement('div');
  container.style.cssText =
    'font-family: Arial, sans-serif; padding: 30px; color: #1a1a1a; background: #fff; width: 780px;';

  const bestSellingHtml =
    data.bestSellingProducts.length > 0
      ? `<h2 style="font-size:15px;font-weight:700;color:#dc2626;border-bottom:2px solid #dc2626;padding-bottom:4px;margin-top:24px;">SẢN PHẨM BÁN CHẠY</h2>
        <table style="width:100%;border-collapse:collapse;font-size:11px;margin-top:8px;">
          <tr style="background:#dc2626;color:#fff;">
            <th style="padding:7px 8px;border:1px solid #ccc;text-align:center;">STT</th>
            <th style="padding:7px 8px;border:1px solid #ccc;text-align:left;">Sản phẩm</th>
            <th style="padding:7px 8px;border:1px solid #ccc;text-align:center;">Đã bán</th>
            <th style="padding:7px 8px;border:1px solid #ccc;text-align:right;">Doanh thu</th>
            <th style="padding:7px 8px;border:1px solid #ccc;text-align:right;">Lợi nhuận</th>
          </tr>
          ${data.bestSellingProducts
            .map(
              (p, i) => `
          <tr style="background:${i % 2 === 1 ? '#fafafa' : '#fff'};">
            <td style="padding:5px 8px;border:1px solid #ddd;text-align:center;">${i + 1}</td>
            <td style="padding:5px 8px;border:1px solid #ddd;">${escapeHtml(p.productName || p.name || '')}</td>
            <td style="padding:5px 8px;border:1px solid #ddd;text-align:center;font-weight:600;color:#2563eb;">${p.totalSold ?? 0}</td>
            <td style="padding:5px 8px;border:1px solid #ddd;text-align:right;font-weight:600;color:#dc2626;">${formatCurrencyVnd(p.totalRevenue ?? 0)}</td>
            <td style="padding:5px 8px;border:1px solid #ddd;text-align:right;font-weight:600;color:#16a34a;">${formatCurrencyVnd(p.totalProfit ?? 0)}</td>
          </tr>`,
            )
            .join('')}
        </table>`
      : '';

  const branchRankingHtml =
    data.branchRanking.length > 0
      ? `<h2 style="font-size:15px;font-weight:700;color:#dc2626;border-bottom:2px solid #dc2626;padding-bottom:4px;margin-top:24px;">XẾP HẠNG CHI NHÁNH</h2>
        <table style="width:100%;border-collapse:collapse;font-size:11px;margin-top:8px;">
          <tr style="background:#dc2626;color:#fff;">
            <th style="padding:7px 8px;border:1px solid #ccc;text-align:center;">STT</th>
            <th style="padding:7px 8px;border:1px solid #ccc;text-align:left;">Chi nhánh</th>
            <th style="padding:7px 8px;border:1px solid #ccc;text-align:right;">Doanh thu</th>
            <th style="padding:7px 8px;border:1px solid #ccc;text-align:center;">Đơn hàng</th>
            <th style="padding:7px 8px;border:1px solid #ccc;text-align:center;">SP bán ra</th>
          </tr>
          ${data.branchRanking
            .map(
              (b, i) => `
          <tr style="background:${i % 2 === 1 ? '#fafafa' : '#fff'};">
            <td style="padding:5px 8px;border:1px solid #ddd;text-align:center;">${i + 1}</td>
            <td style="padding:5px 8px;border:1px solid #ddd;">${escapeHtml(b.branchName || b.name || '')}</td>
            <td style="padding:5px 8px;border:1px solid #ddd;text-align:right;font-weight:600;color:#dc2626;">${formatCurrencyVnd(b.totalRevenue ?? 0)}</td>
            <td style="padding:5px 8px;border:1px solid #ddd;text-align:center;">${b.totalOrders ?? 0}</td>
            <td style="padding:5px 8px;border:1px solid #ddd;text-align:center;">${b.totalProductsSold ?? 0}</td>
          </tr>`,
            )
            .join('')}
        </table>`
      : '';

  container.innerHTML = `
    <div style="text-align:center;margin-bottom:24px;">
      <h1 style="font-size:22px;font-weight:800;margin:0 0 6px 0;color:#111;">BÁO CÁO DOANH THU & PHÂN TÍCH</h1>
      <p style="font-size:12px;color:#666;margin:2px 0;">
        Chi nhánh: ${escapeHtml(data.branchName || 'Tất cả')} &nbsp;|&nbsp;
        Thời gian: ${escapeHtml(data.dateRange || 'N/A')} &nbsp;|&nbsp;
        Ngày xuất: ${formatVnDate(new Date())}
      </p>
    </div>
    <h2 style="font-size:15px;font-weight:700;color:#dc2626;border-bottom:2px solid #dc2626;padding-bottom:4px;margin-top:20px;">TỔNG QUAN</h2>
    <table style="width:100%;border-collapse:collapse;font-size:12px;margin-top:8px;">
      <tr style="background:#dc2626;color:#fff;">
        <th style="padding:8px 12px;border:1px solid #ccc;text-align:left;">Chỉ số</th>
        <th style="padding:8px 12px;border:1px solid #ccc;text-align:right;">Giá trị</th>
      </tr>
      <tr><td style="padding:6px 12px;border:1px solid #ddd;">Tổng doanh thu</td><td style="padding:6px 12px;border:1px solid #ddd;text-align:right;font-weight:600;color:#dc2626;">${formatCurrencyVnd(data.analyticsData?.totalRevenue ?? 0)}</td></tr>
      <tr style="background:#fafafa;"><td style="padding:6px 12px;border:1px solid #ddd;">Tổng lợi nhuận</td><td style="padding:6px 12px;border:1px solid #ddd;text-align:right;font-weight:600;color:#16a34a;">${formatCurrencyVnd(data.analyticsData?.totalProfit ?? 0)}</td></tr>
      <tr><td style="padding:6px 12px;border:1px solid #ddd;">Tổng đơn hàng</td><td style="padding:6px 12px;border:1px solid #ddd;text-align:right;font-weight:600;">${data.analyticsData?.totalOrders ?? 0}</td></tr>
      <tr style="background:#fafafa;"><td style="padding:6px 12px;border:1px solid #ddd;">Sản phẩm bán ra</td><td style="padding:6px 12px;border:1px solid #ddd;text-align:right;font-weight:600;">${data.analyticsData?.totalProductsSold ?? 0}</td></tr>
      <tr><td style="padding:6px 12px;border:1px solid #ddd;">Giá trị đơn hàng TB</td><td style="padding:6px 12px;border:1px solid #ddd;text-align:right;font-weight:600;">${formatCurrencyVnd(data.analyticsData?.avgOrderValue ?? 0)}</td></tr>
    </table>
    ${bestSellingHtml}
    ${branchRankingHtml}
  `;

  container.style.position = 'absolute';
  container.style.left = '-9999px';
  container.style.top = '0';
  document.body.appendChild(container);

  try {
    await html2pdf()
      .set({
        margin: [10, 10, 10, 10],
        filename: `BaoCao_DoanhThu_${getVnTodayStr()}.pdf`,
        image: { type: 'jpeg', quality: 0.98 },
        html2canvas: { scale: 2, useCORS: true, letterRendering: true },
        jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' },
      })
      .from(container)
      .save();
  } finally {
    document.body.removeChild(container);
  }
}
