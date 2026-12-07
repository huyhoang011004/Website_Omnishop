# ĐẶC TẢ PHÂN HỆ ADMIN (`fe-react-omnishop-admin` — Tách từ Next.js)

> Updated: 2026-12-08 | Hiện trạng: Đã hoàn thành toàn bộ `fe-react-omnishop-admin` (Plan 5, Plan 6 & Plan 9: Auth SPA hỗ trợ `admin`/`branch_manager`/`staff`, 16 màn hình quản trị + `/branch/:branchId/*`, White-label Settings & HomeSection, 45/45 Vitest tests). | Stack: React 19 + Vite + TypeScript + `shadcn/ui` + TanStack Query

## 1. Phạm vi 14 Màn Hình Quản Trị
1. **Tổng quan (`/`)**: KPI realtime, biểu đồ kênh/kho (Recharts), feed vận hành, top sản phẩm & chi nhánh (tách từ `app/admin/page.tsx` 394 dòng).
2. **Doanh thu & Phân tích (`/analytics`)**: Bộ lọc thời gian/chi nhánh, biểu đồ, bảng top SP/tồn kho, xuất Excel (`xlsx-js-style`) & PDF (`html2pdf.js`).
3. **Đơn hàng (`/orders`)**: Danh sách, lọc trạng thái, chi tiết, chuyển trạng thái GHN, xóa (`admin` only).
4. **Sản phẩm (`/products`)**: CRUD sản phẩm, biến thể (`variants[]`), ảnh chính & ảnh biến thể, bật/tắt kinh doanh.
5. **Tồn kho (`/inventory`)**: Tồn kho theo chi nhánh, cảnh báo sắp hết/hết hàng, cấu hình ngưỡng, tạo/hủy phiếu nhập kho (`StockReceipt`).
6. **Danh mục (`/categories`)**, **Chi nhánh (`/branches`)**, **Tài khoản (`/accounts`)**, **Voucher (`/vouchers`)**, **Flash Sale (`/flashsales`)**, **Banner (`/banners`)**, **Blog (`/blogs`)**, **Liên hệ (`/contacts`)**, **Duyệt HSSV (`/student-verifications`)**.

## 2. Chuyển Đổi Kiến Trúc & Tối Ưu Khi Tách Sang React Vite SPA
- **Thay thế Next.js BFF & Server Actions:**
  - Chuyển toàn bộ 13 file `features/admin/actions/*-actions.ts` thành `*.service.ts` gọi thẳng `VITE_API_URL/api/v1/*` qua HTTP client dùng chung có Bearer token trong memory + auto-refresh cookie (`withCredentials: true` + Vite dev proxy `/api`).
  - Thay `next/navigation` bằng `react-router-dom`; thay `next/image` bằng `<img>` + `resolveImageUrl`.
  - Thay `POST /api/banners/upload` (Next.js) bằng endpoint NestJS `POST /api/v1/banners/upload`.
- **Tối ưu theo chuẩn `.agents/` (Plan 5 & Plan 6):**
  - Áp dụng TanStack Query (`useQuery` / `useMutation` + `invalidateQueries`) thay cho fetch thủ công trong `useEffect`.
  - Tách nhỏ các file vượt 300 dòng: `ProductFormFields.tsx` (1098 dòng), `flashsales/page.tsx` (781), `banners/page.tsx` (584), `useProduct.ts` (543 — bỏ `form.querySelector` & `parseFloat`, chuyển sang `react-hook-form` + `zod`), `useInventory.ts` (481), `InventoryTable.tsx` (393), `EditBlogModal.tsx` (369), `CreateBlogModal.tsx` (362), `OrderDetailsModal.tsx` (362), `date-range-picker.tsx` (346 — sửa `toISOString().split('T')[0]` sang helper GMT+7), `AdminSidebar.tsx` (341 — sửa lệch key `openGroups`), `export-utils.ts` (317), `useAnalytics.ts` (312 — xóa dead alert `useEffect`), `EditVoucherModal.tsx` (304).
  - Bỏ 100% `any`, thay 100% `window.alert`/`confirm` bằng `AlertDialog` + Toast, thay `react-icons` (`MdHeadset`, `PiStudent`, `Fa*`) bằng `lucide-react`.
