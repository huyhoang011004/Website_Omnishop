# Plan 6: Chuyển Giao & Tối Ưu 7 Modules Admin Phức Tạp Trong `fe_didongviet_admin`

> Status: Done | Created: 2026-12-06 | Target Model: Gemini 4 Hydrogen (Medium) | Depends on: Plan 3, Plan 4, Plan 5

## 1. Overview & Affected Files

- **Mục tiêu:** Hoàn tất việc chuyển giao & tối ưu 7 module Admin phức tạp còn lại từ `fe_didongviet_nextjs/` sang `fe_didongviet_admin/` (`dashboard`, `analytics` + export Excel/PDF, `products`, `inventory`, `orders`, `flashsales`, `banners`), giải quyết dứt điểm tất cả file > 300 dòng (đặc biệt `ProductFormFields.tsx` 1098 dòng, `flashsales/page.tsx` 781 dòng, `banners/page.tsx` 584 dòng, `useProduct.ts` 543 dòng, `useInventory.ts` 481 dòng), bỏ hoàn toàn `any`, `window.alert/confirm`, `form.querySelector`, `parseFloat`, và lỗi múi giờ UTC.
- **Out of scope:** Không sửa `fe_didongviet_nextjs/` (việc xóa `/admin` cũ sẽ thực hiện ở Plan 7 sau khi Plan 6 pass 100%).
- **Affected Files (Track sở hữu độc quyền `fe_didongviet_admin/`):**

| Track | Path | Action | Lý do |
| :--- | :--- | :--- | :--- |
| **Deps** | `fe_didongviet_admin/package.json` | edit | Bổ sung `recharts`, `xlsx-js-style`, `html2pdf.js` (hoặc `@types` cần thiết) |
| **Dashboard** | `fe_didongviet_admin/src/features/dashboard/**` | add | Tách `app/admin/page.tsx` (394 dòng) thành `DashboardPage`, `KpiCardsComponent`, `ChannelChartsComponent`, `RealtimeFeedComponent`, `LeaderboardsComponent`, `dashboard.service.ts` + TanStack Query `refetchInterval: 10000` |
| **Analytics** | `fe_didongviet_admin/src/features/analytics/**` | add | Tách `analytics/page.tsx` (345), `date-range-picker.tsx` (346, fix `vn-date.ts`), `useAnalytics.ts` (312, bỏ dead alert & `any`), `export-utils.ts` (317 -> tách `export-excel.helper.ts` + `export-pdf.helper.ts`) |
| **Products** | `fe_didongviet_admin/src/features/products/**` | add | Tách `ProductFormFields.tsx` (1098 dòng) & `useProduct.ts` (543 dòng) thành `ProductBasicFieldsComponent`, `ProductImagesManagerComponent`, `ProductVariantsManagerComponent`, `ProductVariantRowComponent`, `product.schema.ts` (Zod, bỏ `form.querySelector` & `parseFloat`) |
| **Inventory** | `fe_didongviet_admin/src/features/inventory/**` | add | Tách `useInventory.ts` (481), `InventoryTable.tsx` (393), `inventory-actions.ts` (337); bỏ `window.alert/confirm` ở 4 nơi (`useInventory:391`, `CreateReceiptModal:48`, `ThresholdEditModal:36`, `UpdateStockModal:48`) |
| **Orders** | `fe_didongviet_admin/src/features/orders/**` | add | Migrate `orders` sang TanStack Query; tách `OrderDetailsModal.tsx` (362 -> tách `OrderItemsSectionComponent` & `OrderReturnEvidenceComponent`) |
| **FlashSales** | `fe_didongviet_admin/src/features/flashsales/**` | add | Tách `app/admin/flashsales/page.tsx` (781 dòng) thành `FlashSalePage`, `FlashSaleTableComponent`, `FlashSaleFormModal`, `FlashSaleProductPickerComponent`, `useFlashSale`, `flashsale.schema.ts`; bỏ `confirm()` (`:129`) |
| **Banners** | `fe_didongviet_admin/src/features/banners/**` | add | Tách `app/admin/banners/page.tsx` (584 dòng) thành `BannerPage`, `BannerSectionGridComponent`, `BannerFormModal`, `DeleteBannerModal`, `useBanner`, `banner.schema.ts`; bỏ `confirm()` (`:120`); upload qua NestJS `POST /api/v1/banners/upload` |
| **Router & Docs** | `fe_didongviet_admin/src/app/router.tsx`, `.agents/docs/*` | edit | Gắn đủ 14 routes thật vào Router; cập nhật `CODEBASE_ATLAS.md` & `CHANGELOG.md` |

## 2. Technical Approach & Bản Đồ Tách File (< 300 Dòng)

1. **Module Products (`ProductFormFields.tsx` 1098 dòng + `useProduct.ts` 543 dòng):**
   - Loại bỏ hoàn toàn pattern đọc DOM thủ công `form.querySelector('[name="variant_..."]')` và `parseFloat` (`useProduct.ts:245-286`). Chuyển sang `react-hook-form` (`useForm` + `useFieldArray` cho `variants` và `imagesState`) + Zod schema (`product.schema.ts`).
   - Chia giao diện form thành 4 component con `< 240` dòng: `ProductBasicFieldsComponent.tsx`, `ProductImagesManagerComponent.tsx` (kèm dialog nhập URL), `ProductVariantsManagerComponent.tsx`, `ProductVariantRowComponent.tsx` (nhập giá, màu, RAM/ROM, SKU, tồn kho ban đầu theo chi nhánh).
2. **Module Analytics & Date Picker (`date-range-picker.tsx:92`):**
   - Thay `new Date().toISOString().split('T')[0]` bằng `getVnTodayStr()` từ `@/lib/vn-date`.
   - Tách `date-range-picker.tsx` (346 dòng) thành `DateRangePickerComponent.tsx` + `DatePresetButtonsComponent.tsx`.
   - Xóa khối custom alert dead code tại `analytics/page.tsx:87-101` và `useAnalytics.ts:56-61` (thống nhất dùng Toast `sonner`).
   - Tách `export-utils.ts` (317 dòng) thành `export-excel.helper.ts` và `export-pdf.helper.ts` với strict types (bỏ 15 chỗ `any`).
3. **Module Inventory, Orders, FlashSales, Banners:**
   - Mọi `window.alert(...)` & `window.confirm(...)` thay bằng `toast.error(...)` / `shadcn AlertDialog` xác nhận.
   - Banner upload gọi `POST /api/v1/banners/upload` của NestJS (`multipart/form-data`), hiển thị ảnh qua `resolveImageUrl(banner.imageUrl)`.

## 3. Implementation Tasks (Checklist)

- [x] T1: `fe_didongviet_admin/package.json` - Cài bằng `pnpm add recharts@^3.11 xlsx-js-style html2pdf.js`; kiểm tra `pnpm typecheck` - Depends on: none
- [x] T2: `fe_didongviet_admin/src/features/dashboard/**` - Tạo `dashboard.types.ts`, `dashboard.service.ts`, `DashboardPage.tsx`, `components/KpiCardsComponent.tsx`, `ChannelChartsComponent.tsx`, `RealtimeFeedComponent.tsx`, `LeaderboardsComponent.tsx`; đọc `activeBranchId` từ `BranchScopeContext` (dùng `useQuery({ queryKey: ['dashboard-overview', activeBranchId], refetchInterval: 10000 })`, hiển thị banner tên chi nhánh khi ở scope chi nhánh) - Tiêu chí: mỗi file `< 220` dòng, 0 `any` - Depends on: T1
- [x] T3: `fe_didongviet_admin/src/features/analytics/**` - Tạo `analytics.types.ts`, `analytics.service.ts`, `hooks/useAnalytics.ts`, `utils/export-excel.helper.ts`, `utils/export-pdf.helper.ts`, `components/DateRangePickerComponent.tsx`, `DatePresetButtonsComponent.tsx`, `StatsCardsComponent.tsx`, `BusinessChartsComponent.tsx`, `OrderStockGridComponent.tsx`, `AnalyticsPage.tsx` (sửa `date-range-picker:92` sang `getVnTodayStr()`, xóa dead alert, khóa lọc `branchId` nếu `isBranchLocked` hoặc ẩn bộ lọc chi nhánh nếu `multiBranchEnabled = false`) - Tiêu chí: mỗi file `< 260` dòng, test `vn-date` pass - Depends on: T1
- [x] T4: `fe_didongviet_admin/src/features/products/**` - **[Spec-locked Test]** Tạo `product.types.ts`, `product.schema.ts` (Zod validate tên, brand, category, giá nguyên >= 0, SKU không rỗng), `product.service.ts`, `hooks/useProductForm.ts` (`useForm` + `useFieldArray` thay `form.querySelector`), `hooks/useProductList.ts`, `components/ProductTableComponent.tsx`, `ProductBasicFieldsComponent.tsx`, `ProductImagesManagerComponent.tsx`, `ProductVariantsManagerComponent.tsx`, `ProductVariantRowComponent.tsx`, `modals/CreateProductModal.tsx`, `EditProductModal.tsx`, `DeleteProductModal.tsx`, `ProductsPage.tsx` - Tiêu chí: mọi file `< 280` dòng, 0 `any`, 0 `parseFloat`, `product.schema.spec.ts` pass - Depends on: T1
- [x] T5: `fe_didongviet_admin/src/features/inventory/**` - Tạo `inventory.types.ts`, `inventory.schema.ts`, `inventory.service.ts`, `hooks/useInventory.ts` (< 250 dòng, gắn `activeBranchId` từ `BranchScopeContext`), `components/InventoryTableComponent.tsx` + `InventoryRowComponent.tsx` (< 250 dòng), `modals/UpdateStockModal.tsx`, `CreateReceiptModal.tsx`, `ThresholdEditModal.tsx`, `ReceiptsListModal.tsx`, `CancelReceiptConfirmModal.tsx` (thay `window.alert/confirm`) - Tiêu chí: mỗi file `< 260` dòng, 0 `window.alert/confirm` - Depends on: T1
- [x] T6: `fe_didongviet_admin/src/features/orders/**` - Tạo `order.types.ts`, `order.service.ts`, `hooks/useOrder.ts` (truyền `activeBranchId` từ `BranchScopeContext`), `components/OrderTableComponent.tsx`, `OrderFiltersComponent.tsx`, `OrderItemsSectionComponent.tsx`, `OrderReturnEvidenceComponent.tsx`, `modals/OrderDetailsModal.tsx` (< 240 dòng), `DeleteOrderModal.tsx` (`admin` only), `OrdersPage.tsx` - Tiêu chí: mỗi file `< 250` dòng, 0 `any` - Depends on: T1
- [x] T7: `fe_didongviet_admin/src/features/flashsales/**` - Tách `flashsales/page.tsx` (781 dòng) thành `flashsale.types.ts`, `flashsale.schema.ts`, `flashsale.service.ts`, `hooks/useFlashSale.ts`, `components/FlashSaleTableComponent.tsx`, `FlashSaleProductPickerComponent.tsx`, `modals/FlashSaleFormModal.tsx`, `DeleteFlashSaleModal.tsx`, `FlashSalePage.tsx`; bỏ `confirm()` - Tiêu chí: mỗi file `< 260` dòng, 0 `any` - Depends on: T1
- [x] T8: `fe_didongviet_admin/src/features/banners/**` - Tách `banners/page.tsx` (584 dòng) thành `banner.types.ts`, `banner.schema.ts`, `banner.service.ts` (upload ảnh qua `POST /api/v1/banners/upload`), `hooks/useBanner.ts`, `components/BannerSectionGridComponent.tsx`, `modals/BannerFormModal.tsx`, `DeleteBannerModal.tsx`, `BannersPage.tsx`; bỏ `confirm()` - Tiêu chí: mỗi file `< 250` dòng, 0 `any` - Depends on: T1
- [x] T9: `fe_didongviet_admin/src/app/router.tsx` & Verify toàn app `fe_didongviet_admin` - Gắn đủ 14 trang thật (kèm `/branch/:branchId/dashboard`, `/analytics`, `/orders`, `/inventory`, `/blogs`, `/contacts`, `/student-verifications`, `/staff`) vào Router; kiểm tra độ dài mọi file `< 300` dòng, 0 `any`, 0 `window.alert/confirm`; chạy `pnpm lint && pnpm typecheck && pnpm test && pnpm build`; cập nhật `.agents/docs/CODEBASE_ATLAS.md`, `SRS_SDD.md`, `CHANGELOG.md` - Depends on: T2, T3, T4, T5, T6, T7, T8

## 4. Verification & Testing

- Lệnh kiểm chứng trong `fe_didongviet_admin/`:
  - `pnpm lint`
  - `pnpm typecheck`
  - `pnpm test`
  - `pnpm build`
- Smoke checklist E2E trên trình duyệt (kèm `be_didongviet_nestjs` đang chạy):
  - Đăng nhập admin -> xem Dashboard -> lọc Analytics & xuất file Excel/PDF không lỗi.
  - Tạo/Sửa sản phẩm nhiều biến thể + upload ảnh; tạo phiếu nhập kho & hủy phiếu qua `AlertDialog`; upload Banner qua BE API -> xác nhận ảnh load từ `uploads/banners/`.

## 5. Risks & Rollback

- **Rủi ro:** Thư viện `html2pdf.js` + `xlsx-js-style` có thể gặp cảnh báo ESM/CommonJS bundling trong Vite (`export-utils.ts`). *Giảm thiểu:* Import động `await import('html2pdf.js')` và kiểm tra cấu hình `optimizeDeps` trong `vite.config.ts` ngay tại T1/T3.
- **Rollback:** Chưa gỡ `/admin` bên `fe_didongviet_nextjs/` cho tới khi Plan 6 pass hoàn toàn.

## Changelog

- 2026-12-06: Khởi tạo `plan6.md` chi tiết cho `Gemini 4 Hydrogen (Medium)`; cập nhật `pnpm` & `recharts@^3.11`.
- 2026-12-06: Gắn `BranchScopeContext` (`activeBranchId` / chế độ 1 chi nhánh vs đa chi nhánh) cho `Dashboard`, `Analytics`, `Inventory`, `Orders` và router `/branch/:branchId/*`.

## Execution Log

- **2026-12-06:** Hoàn tất T1–T9. Cài `recharts@^3.11`, `xlsx-js-style`, `html2pdf.js`; thêm `getVnTodayStr()` + `vn-date.spec.ts` và `BranchScopeProvider` (`src/contexts/BranchScopeContext.tsx`, `src/contexts/branch-scope.ts`); chuyển giao & tối ưu 7 module Admin phức tạp (`dashboard`, `analytics`, `products`, `inventory`, `orders`, `flashsales`, `banners`) với mọi file < 260 dòng, 0 `any`, 0 `window.alert/confirm`, 0 `parseFloat`; gắn đủ 14 routes thật + `/branch/:branchId/*` vào `router.tsx`.
- **2026-12-06 (Independent Review Fixes):** Xử lý dứt điểm 6 blocker contract BE–FE (`/analytics/dashboard-overview`, unwrap `{ items }` ở `order.service.ts`, Multer field `'image'` ở `banner.service.ts`, `imagesState` + file prefix `prodimg_`/`variant_` + giữ `importPrice` + reset `isOpen` ở `useProductForm.ts`, luôn gửi `period` hợp lệ `'day'|'week'|'month'|'year'` ở `useAnalytics.ts`/`DateRangePickerComponent.tsx`, sửa `wsSummary` Excel không ghi đè header/KPI).
- **2026-12-07 (Review 6 Fixes R1–R9):** Migrate `eslint.config.js` (ESLint 9 flat config + `pnpm lint` cross-platform), thêm `parseVnDateTimeLocal` (+07:00) cho `flashsale.schema.ts`, đồng bộ `bannerSchema` với `CreateBannerDto`, bổ sung phân trang server-side cho `orders`, hỗ trợ RBAC `branch_manager` (`LoginPage`, `ProtectedAdminRoute`, `router.tsx`, `AdminSidebar`, `BranchScopeContext`, `accounts`, unwrap `/accounts/profile`), truyền `branchId` vào `low-stock`/`old-stock`, map `topSales.images` ở `StockAnalyticsService`, dịch index `variantFiles` khi xóa biến thể và bổ sung unit tests (11 files, 38/38 tests pass).
- **Verification:** `pnpm lint` (0 errors, 0 warnings), `pnpm typecheck` (pass), `pnpm test` (11 files, 38/38 tests pass), `pnpm build` (pass).
