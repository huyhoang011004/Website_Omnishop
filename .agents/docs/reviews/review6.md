# Review 6: Chuyển Giao & Tối Ưu 7 Modules Admin Phức Tạp Trong `fe_didongviet_admin`

> Plan: .agents/docs/plans/plan6.md | Reviewed: 2026-12-07 | Base: dev (0ef383c) | Verdict: Request changes

## 1. Tóm tắt

- Plan 6 (commit `0ef383c`, 99 files thay đổi) đã chuyển giao thành công 7 module quản trị phức tạp (`dashboard`, `analytics`, `products`, `inventory`, `orders`, `flashsales`, `banners`), bổ sung `BranchScopeContext` và gắn đủ 14 trang thật + 8 routes `/branch/:branchId/*` vào `router.tsx`.
- Toàn bộ mã nguồn mới tuân thủ chặt quy chuẩn kích thước file (< 260 dòng/file, lớn nhất là `DateRangePickerComponent.tsx` ~258–259 dòng), 0 `any`, 0 `window.alert`/`confirm`, 0 `parseFloat`, 0 `toISOString().split`, 0 `TODO`/`console.log`; `tsc --noEmit`, `vitest run` (6 files / 23 tests), `vite build` và `eslint "src/**/*.{ts,tsx}" --max-warnings 0` (khi chạy thủ công với biến môi trường) đều pass.
- Tuy nhiên còn **6 Major** và **3 Minor** cần xử lý: script `pnpm lint` lỗi trên Windows & ESLint 9, `toFlashSalePayload` chuyển đổi `datetime-local` không cố định `+07:00`, lệch contract `partner_logos` ở `bannerSchema` vs `CreateBannerDto`, `orderService.getAll` chưa phân trang (chỉ lấy tối đa 20 đơn), thiếu test cho các module/schema mới ngoài `vn-date` & `product.schema`, và `ProtectedAdminRoute` chưa hỗ trợ role `branch_manager` (đồng thời lệch nhỏ tên route/component trong `CODEBASE_ATLAS.md`).

## 2. Đối chiếu với Plan

| Task | Trạng thái | Ghi chú |
| :--- | :--- | :--- |
| T1 (`package.json` deps) | Đạt | Đã cài `recharts`, `xlsx-js-style`, `html2pdf.js`; `pnpm typecheck` pass. |
| T2 (`features/dashboard/**`) | Đạt | Tách đủ `DashboardPage`, `KpiCardsComponent`, `ChannelChartsComponent`, `RealtimeFeedComponent`, `LeaderboardsComponent`, `dashboard.service.ts`; polling `refetchInterval: 10000` + `activeBranchId`. Có 1 minor mismatch field `images` ở `topSales` (R8). |
| T3 (`features/analytics/**`) | Đạt | Đã tách nhỏ < 260 dòng, dùng `getVnTodayStr()`, xóa dead alert, hỗ trợ khóa/ẩn chi nhánh theo `BranchScopeContext`, tách `export-excel.helper.ts` & `export-pdf.helper.ts`. Còn 1 minor ở `low-stock`/`old-stock` chưa truyền `effectiveBranchId` (R7). |
| T4 (`features/products/**`) | Đạt | Dùng `react-hook-form` + `useFieldArray` + Zod (`product.schema.ts`), bỏ `form.querySelector` & `parseFloat`, `product.schema.spec.ts` 5/5 tests pass. Còn 1 minor index `variantFiles` khi xóa biến thể (R9). |
| T5 (`features/inventory/**`) | Đạt | Tách nhỏ < 250 dòng, bỏ 100% `window.alert`/`confirm` sang `AlertDialog` & `toast`, gắn `activeBranchId`. |
| T6 (`features/orders/**`) | Thiếu | Đã chuyển sang TanStack Query, tách `OrderItemsSectionComponent` & `OrderReturnEvidenceComponent`, gắn `activeBranchId`, nhưng `orderService.getAll` chỉ lấy trang 1 (`limit = 20` mặc định của BE) và thiếu phân trang trên UI (R4). |
| T7 (`features/flashsales/**`) | Thiếu | Đã tách nhỏ < 260 dòng, bỏ `confirm()`, thêm `FlashSaleProductPickerComponent`, nhưng `toFlashSalePayload` parse `datetime-local` theo timezone local trình duyệt thay vì `+07:00` (R2). |
| T8 (`features/banners/**`) | Thiếu | Đã tách nhỏ < 250 dòng, bỏ `confirm()`, upload qua `POST /api/v1/banners/upload` (field `'image'`), nhưng `bannerSchema` cho phép `imageUrl` rỗng với `partner_logos` trái với `CreateBannerDto` ở BE (R3). |
| T9 (`router.tsx`, Verify & Docs) | Thiếu | Đã gắn đủ 14 trang thật + `/branch/:branchId/*` vào `router.tsx`; `typecheck`, `test`, `build` pass; tuy nhiên `pnpm lint` trong `package.json` lỗi khi chạy trực tiếp trên Windows/ESLint 9 (R1), thiếu test cho các module mới (R5), và `CODEBASE_ATLAS.md`/`ProtectedAdminRoute` có độ lệch nhỏ (R6). |

- **File ngoài phạm vi / Deviations:**
  - Commit `0ef383c` chỉ chạm `fe_didongviet_admin/` và 4 file docs `.agents/docs/` (`CHANGELOG.md`, `CODEBASE_ATLAS.md`, `SRS_SDD.md`, `plan6.md`), không sửa `fe_didongviet_nextjs/` (đúng Out of scope của Plan 6).
  - Bổ sung `BranchScopeContext.tsx`, `branch-scope.ts`, `AdminLayout.tsx`, `src/types/product.types.ts`, `pnpm-workspace.yaml` đều phục vụ trực tiếp cho yêu cầu branch scope và workspace của Plan 6.

## 3. Phát hiện

| ID | Mức độ | Vị trí (`path:line`) | Vấn đề | Hướng xử lý |
| :--- | :--- | :--- | :--- | :--- |
| R1 | Major | [package.json](file:///d:/PROJECT/Website_Didongviet/fe_didongviet_admin/package.json#L10) | Script `"lint": "ESLINT_USE_FLAT_CONFIG=false eslint src --ext .ts,.tsx --max-warnings 0"` fail trên Windows PowerShell (`'ESLINT_USE_FLAT_CONFIG' is not recognized`) và với ESLint 9.39.5 báo `No files matching the pattern "src" were found`. | Chuyển cấu hình sang `eslint.config.js` (flat config) hoặc dùng `cross-env` và đổi target sang `"src/**/*.{ts,tsx}"` để `pnpm lint` chạy được trực tiếp theo `project.json`. |
| R2 | Major | [flashsale.schema.ts](file:///d:/PROJECT/Website_Didongviet/fe_didongviet_admin/src/features/flashsales/flashsale.schema.ts#L101-L106) | `toVnDateTimeLocalValue` (`:12-28`) format theo `Asia/Ho_Chi_Minh`, nhưng `toFlashSalePayload` lại dùng `new Date(values.startDate).toISOString()` và `new Date(values.endDate).toISOString()`. Chuỗi `YYYY-MM-DDTHH:mm` không có offset bị parse theo timezone OS/browser, gây lệch giờ nếu client không chạy ở GMT+7. | Parse chuỗi `datetime-local` với offset `+07:00` tường minh (hoặc thêm helper `parseVnDateTimeLocal` trong `src/lib/vn-date.ts`) trước khi gọi `.toISOString()`. |
| R3 | Major | [banner.schema.ts](file:///d:/PROJECT/Website_Didongviet/fe_didongviet_admin/src/features/banners/banner.schema.ts#L26-L34) & [banner.dto.ts](file:///d:/PROJECT/Website_Didongviet/be_didongviet_nestjs/src/modules/cms/banner/dto/banner.dto.ts#L19-L21) | `bannerSchema` bỏ qua kiểm tra `imageUrl` khi `position === 'partner_logos'`, nhưng `CreateBannerDto` ở BE bắt buộc `@IsNotEmpty()` cho `imageUrl` ở mọi vị trí, khiến thao tác tạo `partner_logos` không ảnh bị BE trả lỗi 400. | Đồng bộ contract BE–FE: hoặc bắt buộc `imageUrl` cho cả `partner_logos` trong `bannerSchema` (khớp UI `Hình ảnh *` tại `BannerFormModal.tsx:170`), hoặc nới DTO BE bằng `@ValidateIf` nếu cho phép banner chỉ có text `title`. |
| R4 | Major | [order.service.ts](file:///d:/PROJECT/Website_Didongviet/fe_didongviet_admin/src/features/orders/order.service.ts#L40-L53), [OrdersPage.tsx](file:///d:/PROJECT/Website_Didongviet/fe_didongviet_admin/src/features/orders/OrdersPage.tsx#L37-L58) & [order-query.service.ts](file:///d:/PROJECT/Website_Didongviet/be_didongviet_nestjs/src/modules/sales/order/order-query.service.ts#L23-L39) | `OrderQueryService.getAllOrders` phân trang mặc định `page = 1, limit = 20`. `orderService.getAll` không truyền `page`/`limit` và chỉ trả mảng `items`, còn `OrdersPage` lọc tìm kiếm/trạng thái ở client nên mọi đơn hàng ngoài 20 đơn đầu không thể xem hoặc tìm thấy. | Trả về đầy đủ `{ items, total, page, limit }` từ `orderService.getAll`, truyền `page`, `limit`, `status` xuống API và bổ sung thanh phân trang trên `OrderTableComponent` (tương tự `ProductTableComponent`). |
| R5 | Major | [BranchScopeContext.tsx](file:///d:/PROJECT/Website_Didongviet/fe_didongviet_admin/src/contexts/BranchScopeContext.tsx), [flashsale.schema.ts](file:///d:/PROJECT/Website_Didongviet/fe_didongviet_admin/src/features/flashsales/flashsale.schema.ts), [banner.schema.ts](file:///d:/PROJECT/Website_Didongviet/fe_didongviet_admin/src/features/banners/banner.schema.ts) | Ngoài `vn-date.spec.ts` và `product.schema.spec.ts`, các logic mới của Plan 6 (`BranchScopeProvider`, `flashSaleSchema` & timezone round-trip, `bannerSchema`, `inventory.schema.ts`, `order.service.ts` `normalizeOrder`) chưa có unit test bảo vệ. | Bổ sung unit test Vitest cho `flashsale.schema`, `BranchScopeContext` (khóa chi nhánh theo URL & `multiBranchEnabled=false`) và `order.service` (`normalizeOrder` + phân trang). |
| R6 | Major | [ProtectedAdminRoute.tsx](file:///d:/PROJECT/Website_Didongviet/fe_didongviet_admin/src/features/auth/ProtectedAdminRoute.tsx#L25), [auth.types.ts](file:///d:/PROJECT/Website_Didongviet/fe_didongviet_admin/src/types/auth.types.ts#L10) & [CODEBASE_ATLAS.md](file:///d:/PROJECT/Website_Didongviet/.agents/docs/CODEBASE_ATLAS.md#L51-L58) | `ProtectedAdminRoute` chỉ cho phép `'admin' \| 'staff'`, chưa hỗ trợ `'branch_manager'` (đã được BE Plan 4 `1f93430` cấp quyền ở `AnalyticsController` & `OrderController`), khiến `branch_manager` bị chặn `AccessDenied` trên `/branch/:branchId/*`. Ngoài ra `CODEBASE_ATLAS.md:56` và `CHANGELOG.md:10` ghi route `/flash-sales` và tên `FlashSalesPage`/`OrderDetailModal`/`useDashboardStats` lệch với thực tế (`router.tsx:54` là `/flashsales`, `FlashSalePage.tsx`, `OrderDetailsModal.tsx`). | Bổ sung `'branch_manager'` vào `UserRole` và `ProtectedAdminRoute` (cùng phân quyền trang phù hợp với BE); cập nhật chính xác route `/flashsales` và tên component/hook trong `CODEBASE_ATLAS.md` & `CHANGELOG.md`. |
| R7 | Minor | [useAnalytics.ts](file:///d:/PROJECT/Website_Didongviet/fe_didongviet_admin/src/features/analytics/hooks/useAnalytics.ts#L146-L147) & [analytics.service.ts](file:///d:/PROJECT/Website_Didongviet/fe_didongviet_admin/src/features/analytics/analytics.service.ts#L70-L82) | `getLowStockProducts(5, 5)` và `getOldStockProducts(60, 5)` không truyền `effectiveBranchId`, dù BE `analytics.controller.ts:53-75` hỗ trợ `query.branchId`. Khi Admin chọn lọc 1 chi nhánh cụ thể trên `/analytics`, 2 thẻ tồn kho vẫn hiển thị số liệu toàn hệ thống. | Thêm tham số tùy chọn `branchId` vào `analyticsService.getLowStockProducts` / `getOldStockProducts` và truyền `effectiveBranchId` từ `useAnalytics`. |
| R8 | Minor | [LeaderboardsComponent.tsx](file:///d:/PROJECT/Website_Didongviet/fe_didongviet_admin/src/features/dashboard/components/LeaderboardsComponent.tsx#L39) & [stock-analytics.service.ts](file:///d:/PROJECT/Website_Didongviet/be_didongviet_nestjs/src/modules/analytics/stock-analytics.service.ts#L144-L149) | BE `getDashboardOverview` không trả field `images` trong `topSales[]`, khiến `resolveImageUrl(product.images?.[0])` luôn trả `''` và hiển thị icon `<Package />` thay vì ảnh sản phẩm. | Bổ sung `images` từ aggregation `topSales` ở BE hoặc bỏ field `images` bắt buộc trong `TopProductRevenue` (`dashboard.types.ts:31`) nếu chỉ hiển thị icon. |
| R9 | Minor | [useProductForm.ts](file:///d:/PROJECT/Website_Didongviet/fe_didongviet_admin/src/features/products/hooks/useProductForm.ts#L99) & [useProductForm.ts](file:///d:/PROJECT/Website_Didongviet/fe_didongviet_admin/src/features/products/hooks/useProductForm.ts#L215-L220) | `variantFiles` map theo index mảng (`Record<number, File>`). Nếu người dùng chọn ảnh biến thể ở index `i` rồi xóa một biến thể đứng trước qua `useFieldArray.remove`, key `idx` trong `variantFiles` không dịch theo index mới. | Dịch lại map `variantFiles` khi xóa biến thể hoặc gắn key theo `field.id` rồi map sang index thực tế lúc submit `FormData`. |

## 4. Kết quả Verification

| Lệnh (tại `fe_didongviet_admin/`) | Kết quả | Khớp với báo cáo Executor? |
| :--- | :--- | :--- |
| `pnpm lint` | **FAIL** (Exit 1: `'ESLINT_USE_FLAT_CONFIG' is not recognized` trên Windows; nếu đặt env thủ công và chạy `eslint src --ext .ts,.tsx`, ESLint 9.39.5 vẫn lỗi `No files matching the pattern "src" were found`) | Không hoàn toàn — Executor chạy biến thể `eslint "src/**/*.{ts,tsx}" --max-warnings 0` thay cho `pnpm lint`. |
| `$env:ESLINT_USE_FLAT_CONFIG="false"; pnpm exec eslint "src/**/*.{ts,tsx}" --max-warnings 0` | **PASS** (Exit 0, 0 errors, 0 warnings; có warning deprecation `.eslintrc.cjs` từ ESLint 9) | Khớp. |
| `pnpm typecheck` (`tsc --noEmit`) | **PASS** (Exit 0) | Khớp. |
| `pnpm test` (`vitest run`) | **PASS** (Exit 0: 6 test files, 23/23 tests pass) | Khớp. |
| `pnpm build` (`tsc --noEmit && vite build`) | **PASS** (Exit 0: `dist/` built trong 7.04s; có cảnh báo chunk > 500 kB cho `html2pdf` & `index`) | Khớp. |

## 5. Kiểm tra Tài liệu

- `.agents/docs/CHANGELOG.md`: Đã bổ sung mục Plan 6 (`[2026-12-06] - Plan 6`); còn lệch path `/flash-sales` tại dòng 10.
- `.agents/docs/SRS_SDD.md`: Đã thêm 1 dòng Plan 6 vào mục `5. DOCUMENT HISTORY` (dòng 103).
- `.agents/docs/CODEBASE_ATLAS.md`: Đã cập nhật bảng routes `fe_didongviet_admin` (dòng 48–67), nhưng còn lệch tên route `/flash-sales`, một số tên component/hook (`FlashSalesPage.tsx`, `OrderDetailModal.tsx`, `useDashboardStats`, `useOrders`, `useProducts`, `useBanners`) và chưa phản ánh role `branch_manager` ở `fe_didongviet_admin`.
- `.agents/docs/srs_sdd/srs_sdd_fe_admin.md`: Vẫn đang ở trạng thái baseline cũ (ghi 7 modules Plan 6 là "thuộc Plan 6", chưa cập nhật trạng thái đã hoàn thành Plan 6 — cần đồng bộ khi chốt Plan 6).
- `.agents/docs/DATABASE_DICTIONARY.md`: Không thay đổi (đúng phạm vi vì Plan 6 không đổi DB schema).

## 6. Open Questions

1. Về RBAC `branch_manager` & `staff` trên `Inventory` và `Branch`: `AnalyticsController` & `OrderController` ở BE đã cho phép `AccountRole.BRANCH_MANAGER`, nhưng `InventoryController` (`be_didongviet_nestjs/src/modules/fulfillment/inventory/inventory.controller.ts:24`) hiện chỉ ghi `@Roles(AccountRole.ADMIN, AccountRole.STAFF)` và chưa gắn `BranchScopeGuard`. Cần xác nhận ở vòng xử lý tiếp theo xem `branch_manager` có được quyền xem/nhập kho chi nhánh của mình và vào các trang `/branch/:branchId/*` trên `fe_didongviet_admin` hay không.
2. Về Banner `partner_logos`: Xác nhận nghiệp vụ có bắt buộc upload logo ảnh cho `partner_logos` hay cho phép tạo bản ghi chỉ có `title` (không có `imageUrl`).
3. Chưa chạy Smoke E2E trên trình duyệt kèm `be_didongviet_nestjs` live (chỉ kiểm chứng tĩnh, đối chiếu contract DTO/Controller và chạy verify CLI).

## 7. Verdict & Bước tiếp theo

- **Verdict:** **Request changes** (còn 6 Major: R1–R6 và 3 Minor: R7–R9).
- **Bước tiếp theo:** Chạy `/act` (hoặc `/fix`) để xử lý tối thiểu 6 finding Major `R1`–`R6` (khuyến nghị xử lý kèm `R7`–`R9` và cập nhật `srs_sdd_fe_admin.md`), sau đó chạy lại `pnpm lint && pnpm typecheck && pnpm test && pnpm build` trực tiếp trong `fe_didongviet_admin` và review Round 2 trước khi sang Plan 7.

## Round 2 - 2026-12-07

> Reviewed: 2026-12-07 | Base: `a1a7da0` (nhánh `dev`) | Verdict: **Approve**

### 1. Tóm tắt
- Toàn bộ **9 phát hiện (6 Major R1–R6, 3 Minor R7–R9)** từ Round 1 đã được xử lý đầy đủ tại commit `a1a7da0`, không phát sinh lỗi hồi quy hay vi phạm code guard nào (0 `any`, 0 `window.alert/confirm`, 0 `parseFloat`, mọi file sửa đổi `< 260` dòng).
- Tất cả lệnh kiểm chứng chạy trực tiếp tại `fe_didongviet_admin/` (`pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build`) đều pass 100%, trong đó Vitest đạt **11/11 files, 38/38 tests pass**.

### 2. Kiểm chứng xử lý Findings (R1–R9)

| ID | Mức độ | Trạng thái | Kiểm chứng thực tế |
| :--- | :--- | :--- | :--- |
| **R1** | Major | **Fixed** | Đã xóa `.eslintrc.cjs`, thêm `eslint.config.js` (ESLint 9 flat config) và sửa `package.json:10` thành `eslint "src/**/*.{ts,tsx}" --max-warnings 0`; chạy `pnpm lint` trực tiếp trên Windows PASS (0 errors, 0 warnings). |
| **R2** | Major | **Fixed** | Đã thêm `parseVnDateTimeLocal` (`src/lib/vn-date.ts:64-77`) và dùng trong `flashsale.schema.ts:63-64,118-119`, kèm unit test ở `vn-date.spec.ts` & `flashsale.schema.spec.ts`. |
| **R3** | Major | **Fixed** | `banner.schema.ts:13-24` bắt buộc `imageUrl` tối thiểu 1 ký tự cho mọi `position` (đồng bộ với `CreateBannerDto` ở BE), kèm `banner.schema.spec.ts`. |
| **R4** | Major | **Fixed** | `order.service.ts:53-110` unwrap `{ items, total, page, limit }` và truyền `page`/`limit`/`status`; `useOrder.ts:14-60` & `OrderTableComponent.tsx` hỗ trợ phân trang server-side, kèm `order.service.spec.ts`. |
| **R5** | Major | **Fixed** | Đã bổ sung unit test cho `BranchScopeContext.spec.tsx`, `flashsale.schema.spec.ts`, `banner.schema.spec.ts`, `order.service.spec.ts`, `LoginPage.spec.tsx`, `ProtectedAdminRoute.spec.tsx`, `auth.store.spec.ts` và `vn-date.spec.ts`. |
| **R6** | Major | **Fixed** | `auth.types.ts:10,24`, `ProtectedAdminRoute.tsx:28-55`, `router.tsx:47-50`, `sidebar-menu.config.ts:50`, `AdminSidebar.tsx:99-104`, `BranchScopeContext.tsx:39-62` và `auth.service.ts:37-47` đã hỗ trợ đầy đủ `branch_manager` & unwrap `/accounts/profile`; `CODEBASE_ATLAS.md`, `CHANGELOG.md` và `srs_sdd_fe_admin.md` đã đồng bộ chính xác. |
| **R7** | Minor | **Fixed** | `analytics.service.ts:70-95` & `useAnalytics.ts:149-158` đã truyền `effectiveBranchId` vào `low-stock`/`old-stock` và chỉ gọi `getBranchRanking` khi `isAdmin`. |
| **R8** | Minor | **Fixed** | `StockAnalyticsService` (BE commit `b589898`) đã trả `images` trong `topSales`, và `dashboard.types.ts:31` đặt `images?: string[]`. |
| **R9** | Minor | **Fixed** | `useProductForm.ts:225-239` bổ sung `removeVariant` dịch index `variantFiles`, truyền vào `ProductVariantsManagerComponent.tsx:59`, `CreateProductModal.tsx:75` và `EditProductModal.tsx:82`. |

### 3. Kết quả Verification (Round 2)

| Lệnh (`fe_didongviet_admin/`) | Kết quả | Ghi chú |
| :--- | :--- | :--- |
| `pnpm lint` | **PASS** (Exit 0) | 0 errors, 0 warnings (chạy trực tiếp trên Windows) |
| `pnpm typecheck` | **PASS** (Exit 0) | `tsc --noEmit` sạch |
| `pnpm test` | **PASS** (**11/11 files, 38/38 tests**) | Tăng +5 files / +15 tests so với Round 1 |
| `pnpm build` | **PASS** (Exit 0) | `vite build` thành công trong 5.64s |

### 4. Verdict & Bước tiếp theo
- **Verdict:** **Approve** (0 Blocker, 0 Major, 0 Minor). Plan 6 đạt chuẩn đóng hoàn toàn; sẵn sàng chuyển sang các plan tiếp theo. *(Lưu ý kiểm tra thêm quyền `branch_manager` trên `InventoryController` ở BE khi chạy Smoke E2E live).*
