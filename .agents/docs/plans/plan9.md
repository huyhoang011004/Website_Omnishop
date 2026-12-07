# Plan 9: White-Label Đa Ngành Hàng (Hướng A) — Backend `be_didongviet_nestjs` & Admin `fe_didongviet_admin`

> Status: Done | Created: 2026-12-06 | Target Model: Gemini 4 Hydrogen (Medium) | Depends on: Plan 8

## 1. Overview & Affected Files

- **Mục tiêu:** Chuyển đổi dự án từ domain đặc thù điện thoại (Di Động Việt) thành nền tảng E-Commerce White-label (Hướng A — Single-Shop Template có tùy chọn 1 chi nhánh hoặc đa chi nhánh) bán được mọi ngành hàng: tổng quát hóa `StoreSettings`, `Category`, `Product` (Dynamic Variants & Specs), `Order`, thêm module `HomeSection` và nâng cấp giao diện cấu hình tương ứng trong `fe_didongviet_admin/`.
- **Out of scope:** Không làm Multi-Tenant nhiều gian hàng (`shopId`) theo Hướng B. Phần Storefront `fe_didongviet_nextjs/` tách sang Plan 10.
- **Affected Files (2 Track song song tách biệt thư mục app):**

| Track | Path | Action | Lý do |
| :--- | :--- | :--- | :--- |
| **BE Track** | `be_didongviet_nestjs/src/modules/settings/**`, `src/common/utils/email.service.ts` | edit | Mở rộng `StoreSettings` (branding + feature flags + shipping rule), `EmailService` đọc tên shop/hotline từ DB/Config |
| **BE Track** | `be_didongviet_nestjs/src/modules/catalog/category/**`, `product/**` | edit | Thêm `variantAttributes`, `specTemplates`, `seoTitle`, `seoContent`, `faqs[]` cho `Category`; `attributes` & `specs[]` động cho `Product`; endpoint `GET /products/brands` |
| **BE Track** | `be_didongviet_nestjs/src/modules/sales/order/**`, `cart/**`, `voucher/**` | edit | Thêm `selectedAttributes` & `serialNumbers` cho `Order`/`Cart`; chuẩn hóa nhãn nhóm thành viên chung trên `Voucher` |
| **BE Track** | `be_didongviet_nestjs/src/modules/cms/home-section/**`, `src/app.module.ts` | add / edit | Module `HomeSection` cấu hình block sản phẩm trang chủ từ Admin + trigger `RevalidateService` |
| **BE Track** | `be_didongviet_nestjs/src/scripts/migrate-generic-data.ts` | add | Script idempotent chuẩn hóa dữ liệu cũ (`color/ram/rom` $\rightarrow$ `attributes`) & seed `StoreSettings` / `HomeSection` |
| **Admin Track** | `fe_didongviet_admin/src/features/settings/**` | add / edit | Trang `/settings`: Branding (tên, logo, favicon, `--primary`, hotline, SEO), phí ship, và Feature Flags |
| **Admin Track** | `fe_didongviet_admin/src/features/home-sections/**`, `src/app/router.tsx` | add / edit | Trang `/home-sections` quản lý thứ tự, danh mục, theme & số lượng block hiển thị trang chủ |
| **Admin Track** | `fe_didongviet_admin/src/features/categories/**`, `products/**`, `components/layout/**` | edit | Form `Category` (variantAttributes, specTemplates, SEO/FAQ), `ProductVariantsManager`/`SpecsEditor` động theo Category, `AdminHeader`/`Sidebar` đọc `StoreSettings` & ẩn menu theo Feature Flags |
| **Docs** | `.agents/docs/DATABASE_DICTIONARY.md`, `CODEBASE_ATLAS.md`, `SRS_SDD.md`, `CHANGELOG.md` | edit | Đồng bộ collection `storesettings`, `homesections` và field mới ở Bước 3 `/act` |

## 2. Technical Approach — Schema & Contract Tổng Quát

```ts
// 1. StoreSettings Branding & Feature Flags
export interface StoreSettingsContract {
  storeName: string; tagline: string; logoUrl: string; primaryColor: string;
  hotline: string; supportEmail: string; freeShippingThreshold: number; defaultShippingFee: number;
  multiBranchEnabled: boolean; defaultBranchId?: string | null;
  enableTradeIn: boolean; enableStudentVerification: boolean; enableFlashSale: boolean; enableChatbot: boolean;
}

// 2. Dynamic Category, Product Variants & HomeSection
export interface CategoryDynamicConfig {
  variantAttributes: string[]; // VD: ['Màu sắc', 'Size'] hoặc ['Dung tích', 'Mùi hương']
  specTemplates: string[];     // VD: ['Chất liệu', 'Xuất xứ']
  seoTitle?: string; seoContent?: string; faqs: Array<{ question: string; answer: string }>;
}
export interface DynamicVariantInput {
  sku: string; price: number; salePrice?: number; importPrice?: number;
  attributes: Record<string, string>; variantImage?: string;
}
```

- **Tương thích ngược (Zero Breaking):** Giữ trường cũ (`color`, `ram`, `rom`, `imei`) ở dạng optional trong schema Mongoose suốt giai đoạn chuyển đổi; helper đọc/ghi tự đồng bộ từ `attributes` $\leftrightarrow$ fields cũ nếu cần.
- **Màu sắc & Thương hiệu Admin:** `AdminLayout` nạp `GET /api/v1/settings/public` để đặt `document.title`, favicon, logo, `storeName` và CSS variable `--primary`.

## 3. Implementation Tasks (Checklist)

- [x] T1 (BE): `be_didongviet_nestjs/src/modules/settings/**`, `src/common/utils/email.service.ts` - Mở rộng `StoreSettingSchema` & DTOs đủ branding, shipping rule (`freeShippingThreshold`, `defaultShippingFee`), và 5 feature flags; cập nhật `EmailService` dùng `storeName`/`hotline` từ `StoreSettings` thay cho chuỗi cứng `"Di Động Việt Technology"`/`1800.6018` - Tiêu chí: `settings.service.spec.ts` & `email.service.spec.ts` pass - Depends on: none
- [x] T2 (BE): `be_didongviet_nestjs/src/modules/catalog/category/**` & `product/**` - Bổ sung `variantAttributes[]`, `specTemplates[]`, `iconName`, `seoTitle`, `seoContent`, `faqs[]` vào `Category`; bổ sung `variants[].attributes` & `specs[]` (`{ label, value }`) vào `Product` + endpoint `GET /products/brands` (`distinct('brand')`) - Tiêu chí: `category.service.spec.ts` & `product.admin.service.spec.ts` pass - Depends on: T1
- [x] T3 (BE): `be_didongviet_nestjs/src/modules/sales/order/**`, `cart/**`, `src/modules/cms/home-section/**`, `src/app.module.ts` - Hỗ trợ `selectedAttributes` & `serialNumbers` ở `Cart`/`Order`; tạo `HomeSection` (`HomeSectionSchema`, `HomeSectionRepository`, `HomeSectionService`, `HomeSectionController` + CRUD admin + reorder + trigger `RevalidateService`); dùng `freeShippingThreshold`/`defaultShippingFee` từ `StoreSettings` khi tính ship mặc định - Tiêu chí: `home-section.service.spec.ts` & `order-security.spec.ts` pass - Depends on: T2
- [x] T4 (BE): `be_didongviet_nestjs/src/scripts/migrate-generic-data.ts` - **[Spec-locked Test]** Viết script migration idempotent (kèm unit test mapper) chuyển `color/ram/rom` $\rightarrow$ `attributes`, khởi tạo `StoreSettings` mặc định và `HomeSection` mẫu từ các category hiện có - Tiêu chí: chạy script 2 lần không tạo bản ghi trùng - Depends on: T3
- [x] T5 (Admin): `fe_didongviet_admin/src/features/settings/**` & `components/layout/**` - Nâng cấp `SettingsPage` với 2 tab (Thương hiệu & Giao diện / Tính năng & Vận hành); upload logo qua BE; inject `--primary` & `storeName`/`logoUrl` vào `AdminHeader`/`AdminSidebar`; tự động ẩn menu `Flash Sale`, `Duyệt HSSV`, `Chi nhánh` khi flag tương ứng tắt - Tiêu chí: `pnpm typecheck && pnpm test` pass - Depends on: T1
- [x] T6 (Admin): `fe_didongviet_admin/src/features/home-sections/**` & `src/app/router.tsx` - Tạo trang `/home-sections` quản lý danh sách block trang chủ (`title`, chọn `category`, `brandFilter`, `themeColor`, `limit`, `order`, `isActive`) - Tiêu chí: file `< 250` dòng, 0 `any` - Depends on: T3, T5
- [x] T7 (Admin): `fe_didongviet_admin/src/features/categories/**` & `products/**` - Cập nhật `CategoryFormFields` thêm editor cho `variantAttributes`, `specTemplates`, `seoTitle`, `seoContent`, `faqs`; **[Spec-locked Test]** nâng cấp `ProductVariantsManagerComponent` + `ProductSpecsEditorComponent` tự render input biến thể & thông số động theo `Category` đã chọn (test đổi Category -> cập nhật đúng các field biến thể) - Tiêu chí: mọi file `< 280` dòng, `pnpm lint && pnpm typecheck && pnpm test && pnpm build` pass trên cả `be_didongviet_nestjs` và `fe_didongviet_admin` - Depends on: T2, T5
- [x] T8: Verify tổng thể Plan 9 - Chạy full verify trên `be_didongviet_nestjs` và `fe_didongviet_admin`; kiểm tra 0 `any`, 0 file > 300 dòng; đồng bộ `.agents/docs/` - Depends on: T4, T6, T7

## 4. Verification & Testing

- Lệnh kiểm chứng trong `be_didongviet_nestjs/` và `fe_didongviet_admin/`:
  - `pnpm lint && pnpm typecheck && pnpm test && pnpm build`
- `[Spec-locked Test]`:
  - Tạo sản phẩm thời trang (`variantAttributes: ['Màu', 'Size']`) & mỹ phẩm (`['Dung tích', 'Mùi hương']`) không cần field `ram`/`rom`/`imei` vẫn hợp lệ và tạo đơn hàng thành công.
  - Script `migrate-generic-data.ts` chạy 2 lần idempotent, không mất dữ liệu cũ.

## 5. Risks & Rollback

- **Rủi ro:** Đổi shape variant ảnh hưởng dữ liệu cũ đang dùng trên Storefront trước khi chạy Plan 10. *Giảm thiểu:* Giữ fallback đọc `attributes ?? { Màu: color, RAM: ram, ROM: rom }` ở BE và chạy Plan 10 ngay sau Plan 9.
- **Rollback:** Trường `attributes`/`specs` là additive trên MongoDB; rollback code không làm hỏng dữ liệu cũ.

## Changelog

- 2026-12-06: Khởi tạo `plan9.md` — Chuyển đổi Backend & Admin sang White-label đa ngành hàng (Hướng A).

## Execution Log

- 2026-12-08: Hoàn thành T1–T8 Plan 9 (BE `be_didongviet_nestjs` & Admin `fe_didongviet_admin`), xử lý 4 blockers từ Independent Review Gate (`CategoryService.update`, lọc `specs` rỗng ở `useProductForm.ts`, tách `normalizeVariantInput` khỏi `product-admin.service.ts`, bọc `resolveImageUrl` cho logo/favicon), đồng bộ docs và verify pass toàn bộ (`be_didongviet_nestjs` 37/37 suites 192 tests; `fe_didongviet_admin` 13/13 files 43 tests).
- 2026-12-08: Xử lý toàn bộ findings `R1–R7` từ `review9.md`: đồng bộ `attributes` fallback & validate phẳng (`R1`, `R7`), `itemsPrice >= freeShippingThreshold` + `order-pricing.service.spec.ts` (`R2`), chuẩn hóa nhãn nhóm thành viên ưu đãi trên `Voucher` & `order.types.ts` (`R3`), thêm `Category.description` (`R4`), tự thay `specTemplates` khi spec rỗng (`R5`), chặn URL scheme nguy hiểm ở `StoreSettings` (`R6`). Independent Reviewer (`Gemini 4 Hydrogen - High`) trả về `APPROVED`.
