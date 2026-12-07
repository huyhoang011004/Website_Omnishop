# Plan 3: Chuyển Đổi `Catalog`, `CMS` & `Fulfillment` Sang `be_didongviet_nestjs`

> Status: Done | Created: 2026-12-06 | Target Model: Gemini 4 Hydrogen (Medium) | Depends on: Plan 2

## 1. Overview & Affected Files

- **Mục tiêu:** Chuyển đổi 10 module thuộc 3 domain (`Category`, `Product`, `FlashSale`, `Banner`, `Blog`, `Contact`, `Review`, `Branch`, `GHN`, `Inventory` + `StockReceipt`) từ `be_didongviet_expressjs/` sang `be_didongviet_nestjs/` theo chuẩn `create-nestjs-module`, đồng thời khắc phục triệt để các lỗi kiến trúc, RBAC, transaction, hiệu năng và upload bảo mật.
- **Out of scope:** Domain `sales` (`Cart`, `Order`, `Payment`, `Voucher`) và `analytics` (thuộc Plan 4). Không sửa `fe_didongviet_nextjs/` hoặc `be_didongviet_expressjs/`.
- **Affected Files (Track sở hữu độc quyền `be_didongviet_nestjs/`):**

| Track | Path | Action | Lý do |
| :--- | :--- | :--- | :--- |
| **Core Helper** | `be_didongviet_nestjs/src/common/services/revalidate.service.ts` | add | Gọi bất đồng bộ `POST /api/revalidate` (secret header) tới Next.js Storefront khi Product/Category/Banner/Blog/FlashSale đổi |
| **Catalog** | `be_didongviet_nestjs/src/modules/catalog/category/**` | add | Migrate `Category` (`category.controller.js`, `category.admin.controller.js`, fix trùng `protect`) |
| **Catalog** | `be_didongviet_nestjs/src/modules/catalog/product/**` | add | Migrate `Product` (tách `product.controller.js` 428 dòng, `product.admin.service.js` 366 dòng, `product.service.js` 345 dòng -> `< 280` dòng/file; transaction tạo Inventory; escape regex; cap `limit`) |
| **Catalog** | `be_didongviet_nestjs/src/modules/catalog/flash-sale/**` | add | Migrate `FlashSale` (dùng `vn-date.helper.ts` thay `getHours()/setHours`) |
| **CMS** | `be_didongviet_nestjs/src/modules/cms/banner/**` | add | Migrate `Banner` + bổ sung `POST /api/v1/banners/upload` (`AdminGuard`, check magic-bytes + size <= 5MB, lưu `uploads/banners/`) |
| **CMS** | `be_didongviet_nestjs/src/modules/cms/blog/**` | add | Migrate `Blog` (tách `BlogService` + `BlogRepository`, escape regex, DTO validation, trigger revalidate) |
| **CMS** | `be_didongviet_nestjs/src/modules/cms/contact/**` | add | Migrate `Contact` (`contact.controller.js` 219 dòng -> `ContactService` + `ContactRepository`, check ownership ở `soft-delete`) |
| **CMS** | `be_didongviet_nestjs/src/modules/cms/review/**` | add | Migrate `Review` (`review.controller.js` 246 dòng -> `ReviewService` + `ReviewRepository`, check `order.user === currentUser._id`, nén ảnh/video qua `MediaService`) |
| **Fulfillment** | `be_didongviet_nestjs/src/modules/fulfillment/branch/**` | add | Migrate `Branch` (fix trùng `protect, adminRole`, validate `ParseObjectIdPipe` cho `/:id/inventory`) |
| **Fulfillment** | `be_didongviet_nestjs/src/modules/fulfillment/ghn/**` | add | Migrate `GHN` (`ghn.service.js` 224 dòng -> `GhnService` + DTOs + timeout `AbortSignal`) |
| **Fulfillment** | `be_didongviet_nestjs/src/modules/fulfillment/inventory/**` | add | Migrate `Inventory` & `StockReceipt` (gắn `RolesGuard('admin','staff')`, thay load-all-in-RAM bằng MongoDB Aggregation phân trang, tách `inventory.admin.service.js` 446 dòng) |
| **App Wiring** | `be_didongviet_nestjs/src/app.module.ts` | edit | Đăng ký `CatalogModule`, `CmsModule`, `FulfillmentModule`, `RevalidateModule` |
| **Docs** | `.agents/docs/CODEBASE_ATLAS.md`, `DATABASE_DICTIONARY.md`, `SRS_SDD.md`, `CHANGELOG.md` | edit | Cập nhật map & trạng thái module ở Bước 3 `/act` |

## 2. Technical Approach & Sửa Lỗi Theo Module

1. **Product (`product.controller.js:12-25,89` & `product.admin.service.js:110-120`):**
   - Bọc tạo `Product` + tạo `Inventory` ban đầu trong `connection.startSession()` + `insertMany` (tránh mồ côi Inventory nếu lỗi giữa vòng lặp); rollback file vật lý nếu transaction abort.
   - Bổ sung `escapeRegex(search)` và `limit = Math.min(limit, 100)` cho mọi list/search query; dùng `.lean().select(...)` trên read-only endpoints.
   - Kiểm tra xem FE `product-actions.ts:157-238` gọi `/products/:id/images/...`: nếu cần giữ tương thích, triển khai đầy đủ 4 endpoint quản lý ảnh (`PUT /:id/images/:imageId`, `DELETE /:id/images/:imageId`, `PUT /:id/images/reorder`, `PUT /:id/images/:imageId/thumbnail`) với `AdminGuard`.
2. **Inventory (`inventory.route.js:8-32` & `inventory.admin.service.js:112-119`):**
   - **[Security]** Khóa toàn bộ `InventoryController` bằng `@UseGuards(JwtAuthGuard, RolesGuard)` (`@Roles('admin', 'staff')`).
   - **[Performance]** Thay thế `Product.find(query).populate('inventories')` + `.filter().slice()` trong RAM bằng MongoDB Aggregation pipeline (`$lookup` `inventories`, `$unwind`/`$filter`, `$facet` lấy `total` + `paginatedData`).
   - Lưu cấu hình `lowStockThreshold` an toàn (hỗ trợ fallback `GLOBAL_CONFIG_DUMMY` hiện có để không mất data cũ).
3. **Banner Upload & Cache Revalidation:**
   - Tạo `POST /api/v1/banners/upload` (`@Roles('admin')`, Multer memory/disk + check magic bytes JPEG/PNG/WEBP + limit `5MB`, trả `{ success: true, url: '/uploads/banners/<name>' }`).
   - Copy dữ liệu mẫu nếu có từ `fe_didongviet_nextjs/public/banners/` sang `be_didongviet_nestjs/uploads/banners/` (static alias `/banners` đã mở ở Plan 2).
   - `RevalidateService` gọi `POST ${FE_SHOP_REVALIDATE_URL}` kèm header `x-revalidate-secret` (timeout 3s, non-blocking warning nếu Next.js chưa chạy).
4. **FlashSale & Review:**
   - `FlashSaleController`/`Service`: thay `now.getHours()` và `startTime.setHours(activeSlot,0,0,0)` (`flashSale.controller.js:6,56`) bằng `VnDateHelper` (`Asia/Ho_Chi_Minh`).
   - `ReviewService`: xác minh `String(order.user) === String(currentUser._id)` trước khi cho phép đánh giá theo `orderId` (chống đánh giá hộ đơn người khác).

## 3. Implementation Tasks (Checklist)

> Có thể chia 3 worker song song nếu không đụng chung `app.module.ts`: Track Catalog, Track CMS, Track Fulfillment (tách riêng file sửa `app.module.ts` ở task cuối T9).

- [x] T1: `be_didongviet_nestjs/src/common/services/revalidate.service.ts` & `common.module.ts` - Tạo global `RevalidateService` gọi `POST /api/revalidate` với `AbortSignal.timeout(3000)` khi dữ liệu public thay đổi - Tiêu chí: unit test mock `fetch` kiểm chứng không throw khi Next.js offline - Depends on: none
- [x] T2: `be_didongviet_nestjs/src/modules/catalog/category/**` - Migrate `CategorySchema`, `CategoryRepository`, `CategoryService`, `CategoryController`, `CategoryAdminController`, DTOs (`CreateCategoryDto`, `UpdateCategoryDto`); tự động tính `ancestors` khi tạo/sửa `parentCategory` - Tiêu chí: `category.service.spec.ts` pass, file `< 250` dòng - Depends on: T1
- [x] T3: `be_didongviet_nestjs/src/modules/catalog/product/**` - Tách thành `ProductSchema`, `ProductRepository`, `ProductPublicService`, `ProductAdminService`, `ProductFormatterHelper`, `ProductController`, `ProductAdminController`, DTOs; bọc `createProduct` + `Inventory` trong transaction; bổ sung image endpoints; escape regex & cap `limit <= 100` - Tiêu chí: `product.service.spec.ts` & `product.admin.service.spec.ts` pass, mỗi file `< 280` dòng - Depends on: T2
- [x] T4: `be_didongviet_nestjs/src/modules/catalog/flash-sale/**` - Migrate `FlashSaleSchema`, `FlashSaleRepository`, `FlashSaleService`, `FlashSaleController`, `FlashSaleAdminController`, DTOs; **[Spec-locked Test]** kiểm chứng `getCurrentFlashSale` xác định đúng slot theo `Asia/Ho_Chi_Minh` khi chạy test dưới `TZ=UTC` - Depends on: T3
- [x] T5: `be_didongviet_nestjs/src/modules/cms/banner/**` & `blog/**` - Migrate `Banner` (thêm `POST /banners/upload` `@Roles('admin')`, check magic-byte/MIME/size <= 5MB) và `Blog` (DTO, slug uniqueness check, SEO meta, trigger `RevalidateService`) - Tiêu chí: **[Spec-locked Test]** reject file `.svg`/`.html`/giả MIME tại `/banners/upload`; `banner.service.spec.ts` & `blog.service.spec.ts` pass - Depends on: T1
- [x] T6: `be_didongviet_nestjs/src/modules/cms/contact/**` & `review/**` - Migrate `Contact` (`soft-delete` chỉ cho `staff/admin` hoặc chủ phiếu `contact.user`) và `Review` (bắt buộc check `order.user === req.user._id`, nén ảnh/video qua `MediaService`, bảo toàn static hook tính `ratingsAverage`/`ratingsCount`) - Tiêu chí: `review.service.spec.ts` & `contact.service.spec.ts` pass - Depends on: T3
- [x] T7: `be_didongviet_nestjs/src/modules/fulfillment/branch/**` & `ghn/**` - Migrate `Branch` (`2dsphere` index, `ParseObjectIdPipe` cho `/:id/inventory`, không cho xóa branch còn inventory nếu có ràng buộc an toàn) và `GHN` (`GhnService` + DTOs cho `/fee`, `/districts`, `/wards`, `/order/:orderCode` có timeout 5s) - Tiêu chí: `branch.service.spec.ts` & `ghn.service.spec.ts` pass - Depends on: T1
- [x] T8: `be_didongviet_nestjs/src/modules/fulfillment/inventory/**` - **[Spec-locked Test]** Migrate `Inventory` & `StockReceipt` thành `InventoryRepository`, `StockReceiptRepository`, `InventoryQueryService`, `InventoryReceiptService`, `InventoryController`; khóa toàn bộ endpoints với `@Roles('admin', 'staff')`; viết Aggregation phân trang cho `low-stock` & `out-of-stock` (không load full Product vào RAM); bọc `createStockReceipt` & `cancelStockReceipt` trong transaction - Tiêu chí: `inventory.service.spec.ts` pass (kèm test `401/403` cho role `user`) - Depends on: T3, T7
- [x] T9: `be_didongviet_nestjs/src/app.module.ts` & Verify tổng thể Plan 3 - Import `CatalogModule`, `CmsModule`, `FulfillmentModule`; chạy `pnpm lint && pnpm typecheck && pnpm test && pnpm build`; kiểm tra 0 file > 300 dòng, 0 `any`, 0 `@InjectModel` ngoài `*.repository.ts`; cập nhật `.agents/docs/` - Depends on: T4, T5, T6, T8

## 4. Verification & Testing

- Lệnh kiểm chứng trong `be_didongviet_nestjs/`:
  - `pnpm lint`
  - `pnpm typecheck`
  - `pnpm test` (chạy thêm `TZ=UTC pnpm test` cho `flash-sale.service.spec.ts`)
  - `pnpm build`
- `[Spec-locked Test]` trọng yếu:
  - Role `user` gọi bất kỳ endpoint `GET/POST/PUT /api/v1/inventory/*` phải nhận `403`.
  - `POST /api/v1/banners/upload` từ chối user thường (`403`) và file giả mạo MIME/SVG/HTML (`400`).
  - `getCurrentFlashSale` trả đúng khung giờ GMT+7 dưới môi trường `TZ=UTC`.

## 5. Risks & Rollback

- **Rủi ro:** Aggregation của `getLowStockProducts` phức tạp nếu SKU/branch nhiều -> viết unit test với dataset mẫu (0 stock, low stock, out-of-stock) đối chiếu output với `inventory.admin.service.js`.
- **Rollback:** Tách module trong `be_didongviet_nestjs/`; không ảnh hưởng `be_didongviet_expressjs/`.

## Changelog

- 2026-12-06: Khởi tạo `plan3.md` chi tiết cho `Gemini 4 Hydrogen (Medium)`; cập nhật lệnh verify sang `pnpm`.

## Execution Log

- **2026-12-06 (R1–R7):** Hoàn tất xử lý toàn bộ phát hiện review Plan 3 (R1–R7), bổ sung test cho `ProductImageService`, `ProductAdminService.updateProduct`, `ProductPublicService`, `InventoryQueryService` & `InventoryReceiptService` (25/25 suites, 142/142 tests pass, `lint`/`typecheck`/`build` pass, Independent Review Gate `APPROVED`).
- **2026-12-06:** Hoàn tất T1–T9 (`RevalidateService` + `CommonModule`, `CatalogModule`, `CmsModule`, `FulfillmentModule`, wiring `AppModule`, 23/23 test suites / 124 tests pass dưới cả `TZ=UTC`, `lint`/`typecheck`/`build` pass). Đã vượt qua Independent Review Gate (`APPROVED`, 0 blockers).
