# NHẬT KÝ THAY ĐỔI HỆ THỐNG (CHANGELOG)

> Ghi nhận các Plan, Bugfix và mốc nâng cấp kỹ thuật theo thứ tự mới nhất lên trên. Khi vượt ~600 dòng, chuyển các khối cũ sang `.agents/docs/changelogs/CHANGELOG_ARCHIVE_V<N>.md`.

---

## [2026-12-08] - Fix Review 10 (R1–R5) trên `fe-nextjs-omnishop` & Đồng bộ Tài liệu OmniShop
- **Branding, Settings & Liên hệ (`R1`, `R2`):** Bọc `resolveImageUrl()` cho `logoUrl` & `faviconUrl` trong `settings.service.ts`; chuyển `app/(shop)/contact/page.tsx` sang RSC đọc `getPublicSettings()` và bỏ địa chỉ cũ/`/he-thong-cua-hang`; thay các CTA `/dien-thoai` ở `CartEmptyState`, `cart/page.tsx`, `RecommendedSection` về `/`; bỏ `'tìm điện thoại ...'` và preset điện thoại trong `useChatbot.ts` cùng token màu `primary` ở `ChatbotWindow.tsx`.
- **White-label UI & HomeSection Descendants (`R4`, `R5`):** Dọn sạch nhãn `D.Member`, `'máy'`, `'Pro Max'`/`'Ultra'`, `'thiết bị di động'`, fallback `'dien-thoai'` (`-> 'san-pham'`), special-case `Apple`/`Samsung` ở `ProductCard`/`BrandFilters`/`search/page.tsx` và `PartnerLogos` fallback cứng; truyền `storeName`/`hotline` vào `ProductFAQ`; thêm `features/home/utils/section-products.ts` (`collectDescendantCategoryIds`, `filterProductsForSection`) kết hợp `getCategoryProducts()` ở `(shop)/page.tsx` để hỗ trợ danh mục con và không bị giới hạn 100 sản phẩm toàn shop.
- **Test, Review & Docs Sync (`R3`):** Bổ sung `src/__tests__/white-label-regressions.spec.ts` (`20/20` tests, `lint`, `typecheck`, `next build` pass); Independent Reviewer (`Gemini 4 Hydrogen - High`) trả về **`APPROVED`**; đồng bộ tên thư mục `be-nestjs-omnishop`, `fe-react-omnishop-admin`, `fe-nextjs-omnishop` trên `CODEBASE_ATLAS.md`, `SRS_SDD.md`, `DATABASE_DICTIONARY.md`, `srs_sdd/*.md`, `project-context.md` và `README.md`.

## [2026-12-08] - Plan 10: White-Label Đa Ngành Hàng — Storefront `fe-nextjs-omnishop` & Đổi Tên 3 App OmniShop
- **Branding & Theme Injection (`T1`):** Tạo `src/features/settings/services/settings.service.ts` (`getPublicSettings`, `sanitizeCssColor` chặn CSS injection), cập nhật `RootLayout` (`generateMetadata`, CSS `--primary`), `globals.css` (`--color-brand-primary`, gỡ toàn bộ `didongviet-red`), `Header` & `Footer` đọc `storeName`, `logoUrl`, `hotline`, `supportEmail`, `tagline` từ DB.
- **Dynamic Home, Category & Feature Flags (`T2`, `T3`):** Trang chủ `(shop)/page.tsx` render theo `HomeSection[]` (`GET /api/v1/home-sections`) và ẩn `FlashSaleSection` / `TradeInSection` theo feature flags; xóa `product-filters.ts`, `category-menu.ts`, `menu.ts`, `category-seo.ts`; chuyển `CategoriesSection` / `CategoriesMegaMenu` sang cây `Category` động từ BE và `BrandFilters` sang `GET /api/v1/products/brands`.
- **Dynamic Variants, Specs & Spec-locked Tests (`T4`):** Thêm `src/features/products/utils/variant-attributes.ts` (`getVariantAttributeGroups`, `formatVariantLabel`, `getProductSpecsList`) hỗ trợ cả `attributes` động (`{ Màu, Size }`) lẫn legacy (`color/ram/rom`) trên `ProductVariantPicker`, `ProductSpecs`, `ProductDescription`, `CartItem`, `CartVariantSelectorPopover`, `HeaderCartDropdown`, `CheckoutProductList`, `OrderCard`, `OrderDetailModal`; khóa `/trade-in` (`notFound()`) khi `!enableTradeIn` và ẩn tab/khối HSSV khi `!enableStudentVerification`.
- **Generic Chatbot (`T5`):** Cập nhật `chatbot-cache.ts` (`limit=100`), `chatbot-matcher.ts` (flatten `Category.children[]`, match brand/category/specs động), `chatbot-faq.ts` và `chatbot-parser.ts` (hỗ trợ giá `k`/`nghìn` và `triệu`); bổ sung `variant-attributes.spec.ts` & `chatbot-matcher.spec.ts` (`17/17` tests pass).
- **Đổi tên 3 App & Verify (`T6`, `T7`):** Dùng `git mv` đổi `be_didongviet_nestjs` -> `be-nestjs-omnishop`, `fe_didongviet_admin` -> `fe-react-omnishop-admin`, `fe_didongviet_nextjs` -> `fe-nextjs-omnishop`; cập nhật `package.json`, `.agents/project.json`, `.agents/rules/project-context.md`, `README.md` và `.agents/docs/*`; Independent Reviewer (`Gemini 4 Hydrogen - High`) trả về **`APPROVED`**.

## [2026-12-08] - Fix Review 9 (R1–R7) trên `be_didongviet_nestjs` & `fe_didongviet_admin`
- **Sản phẩm & Danh mục (`R1`, `R4`, `R5`, `R7`):** Đồng bộ `attributes` khi sửa input fallback `color`/`ram`/`rom` ở `ProductVariantRowComponent.tsx` (dùng `form.getValues` tránh stale closure); tự làm mới `specTemplates` khi danh sách `specs` hiện tại đều rỗng giá trị (`ProductSpecsEditorComponent.tsx`); thêm `IsFlatStringRecordConstraint` + sanitize chuỗi phẳng ở `normalizeVariantInput`; bổ sung field `description` cho `Category` schema/DTO/service khớp Admin UI.
- **Đơn hàng, Voucher & Settings (`R2`, `R3`, `R6`):** Đổi điều kiện miễn phí ship `OrderPricingService` sang `itemsPrice >= freeShippingThreshold` kèm unit test `order-pricing.service.spec.ts`; chuẩn hóa nhãn nhóm thành viên ưu đãi trên module `Voucher` (BE + Admin) và bổ sung `selectedAttributes`/`serialNumbers` trong `fe_didongviet_admin/src/types/order.types.ts`; chặn scheme nguy hiểm cho `logoUrl`/`faviconUrl` trong `UpdateStoreSettingDto` và `storeSettingsSchema`.
- **Verify & Independent Review Gate:** `be_didongviet_nestjs` (`38/38` suites, `195/195` tests) và `fe_didongviet_admin` (`13/13` files, `45/45` tests) pass `lint`, `typecheck`, `test`, `build`; Independent Reviewer (`Gemini 4 Hydrogen - High`) trả về **`APPROVED`**.

## [2026-12-08] - Plan 9: White-Label Đa Ngành Hàng (Hướng A) — `be_didongviet_nestjs` & `fe_didongviet_admin`
- **Settings & Branding (`T1`, `T5`):** Tạo module `SettingsModule` (`storesettings` singleton, `GET /api/v1/settings/public`, `GET/PUT /api/v1/settings`, `POST /api/v1/settings/upload`), cập nhật `EmailService` dùng `storeName`/`hotline`/`primaryColor` từ DB (kèm sanitize HTML/header); dựng trang `/settings` trên Admin (2 tab Branding & Vận hành/Feature Flags) và cập nhật `AdminLayout`/`AdminHeader`/`AdminSidebar` tự inject `--primary`, `storeName`, logo, favicon và ẩn menu theo feature flags.
- **Dynamic Catalog (`T2`, `T7`):** Mở rộng `Category` (`variantAttributes[]`, `specTemplates[]`, `iconName`, `seoTitle`, `seoContent`, `faqs[]`) và `Product` (`variants[].attributes`, `specs[]`, `GET /api/v1/products/brands`) giữ tương thích ngược; nâng cấp `CategoryFormFields`, `ProductVariantsManagerComponent`, `ProductSpecsEditorComponent` render động theo Category.
- **Sales & HomeSection (`T3`, `T6`):** Hỗ trợ `selectedAttributes` & `serialNumbers` ở `Cart`/`Order`, đọc `freeShippingThreshold`/`defaultShippingFee` từ `StoreSettings` trong `OrderPricingService`; tạo `HomeSectionModule` (`homesections`, CRUD + `PUT /reorder` + `RevalidateService`) và trang `/home-sections` trên Admin.
- **Migration & Verify (`T4`, `T8`):** Viết script idempotent `be_didongviet_nestjs/src/scripts/migrate-generic-data.ts` (kèm `[Spec-locked Test]`); xử lý 4 blockers từ Independent Review Gate (`CategoryService.update`, lọc `specs` rỗng ở `useProductForm.ts`, tách `normalizeVariantInput` khỏi `product-admin.service.ts` xuống 278 dòng, bọc `resolveImageUrl` cho logo/favicon). `be_didongviet_nestjs` (37/37 suites, 192 tests) và `fe_didongviet_admin` (13/13 files, 43 tests) pass `lint`, `typecheck`, `test`, `build`.

## [2026-12-07] - Fix Review 8 (R1–R4) trên `fe_didongviet_nextjs` & Docs
- Sửa contract `getRelatedBlogs` (`src/features/blogs/services/blog.service.ts`) đổi query param `exclude` → `currentId` khớp `QueryRelatedBlogDto` phía NestJS/ExpressJS (kèm regression test `src/__tests__/blog-service.test.ts`, **11/11 tests pass**).
- Xóa dead hook `src/features/home/hooks/useShop.ts`, sửa `useCategory.ts` tránh fetch lặp ở danh mục có `0` sản phẩm, và truyền `initialProducts` (`isUsed=false`) từ `[productSlug]/page.tsx` xuống `ProductDetailClient.tsx` → `RelatedProducts.tsx`.
- Đồng bộ `.agents/docs/CODEBASE_ATLAS.md` (`Frontend Storefront & Auth`) và `README.md` theo kiến trúc monorepo `be_didongviet_nestjs`, `fe_didongviet_nextjs` (Plan 7–8), `fe_didongviet_admin` và `pnpm`.

## [2026-12-07] - Plan 8: Tối ưu Storefront `fe_didongviet_nextjs` (RSC, SEO, Diệt `any` & Tách File > 300 Dòng)
- **Strict Types & Server Services (`T1`):** Chuẩn hóa interfaces tại `src/types/` (`common.d.ts`, `product.d.ts`, `order.d.ts`, `auth.d.ts`, `contact.d.ts`, `voucher.d.ts`), dựng `src/lib/server-fetch.ts` và các RSC services (`home.service.ts`, `category.service.ts`, `product.service.ts`, `blog.service.ts`, `voucher.service.ts`) với `next: { revalidate, tags }` tương thích `POST /api/revalidate`.
- **Public RSC & SEO (`T2`, `T3`, `T4`):** Chuyển `app/(shop)/page.tsx`, `(category)/trade-in/page.tsx`, `[categorySlug]/page.tsx`, `[productSlug]/page.tsx`, `blogs/page.tsx`, `blogs/[slug]/page.tsx`, `vouchers/page.tsx`, `contact/page.tsx` sang Server Components + `metadata`/`generateMetadata` + `<Suspense>`, đẩy tương tác xuống `*Client.tsx`; tách `ProductSection.tsx`, `trade-in/page.tsx`, `ProductInfo.tsx`, `ProductReviews.tsx`, `contact/page.tsx` xuống `< 250` dòng.
- **Cart, Checkout, Profile & Orders (`T5`, `T6`, `T7`):** Tách `cart/page.tsx`, `CartItem.tsx`, `useCheckoutState.ts`, `checkout/page.tsx`, `AddressModal.tsx`, `StudentProfileTab.tsx`, `useInfo.ts` (gỡ `useCheckout.ts` dead code); thay toàn bộ `window.alert/confirm` bằng `toast` + `Dialog`; hỗ trợ `GET /api/v1/settings/public` tự chọn `defaultBranchId` & ẩn `BranchSelector` khi `multiBranchEnabled = false`; bỏ `parseFloat` tại `checkout/success/page.tsx:70`.
- **Chatbot & Lint Lock (`T8`):** Tách `app/api/chatbot/route.ts` sang `src/features/chatbot/server/*`; loại bỏ toàn bộ `any` toàn `fe_didongviet_nextjs` và khóa `'@typescript-eslint/no-explicit-any': 'error'` trong `eslint.config.mjs`.
- **Verify & Independent Review Gate (`T9`):** `pnpm lint` (0 errors), `pnpm typecheck` (0 errors), `pnpm test` (10/10 pass), `pnpm build` (exit 0); toàn bộ file nghiệp vụ `< 300` dòng (chỉ `components/ui/sidebar.tsx` của shadcn); Independent Reviewer (`Gemini 4 Hydrogen - High`) trả về **`APPROVED`** sau khi xử lý 3 blockers (`R1`–`R3`).

## [2026-12-07] - Fix Review 7 (R1–R5) trên `fe_didongviet_nextjs`
- Bảo mật `POST /api/revalidate` (`src/app/api/revalidate/route.ts`, `src/lib/revalidate.ts`): kiểm tra `x-revalidate-secret` bằng `crypto.timingSafeEqual` trước khi parse JSON body và bắt buộc `paths` bắt đầu bằng `/` (kèm 2 test hồi quy, **10/10 tests pass**).
- Sửa 4 lỗi `react-hooks/set-state-in-effect` trên các file Plan 7 (`header.tsx`, `HeaderSearch.tsx`, `useChatbot.ts`) bằng `useSyncExternalStore` / `requestAnimationFrame` / event handler `toggleChat` (đạt 0 lỗi lint trên toàn bộ file Plan 7; còn 38 lỗi baseline ở `(shop)` chuyển sang Plan 8).
- Chuyển `src/middleware.ts` sang `src/proxy.ts` (`proxy()`) chuẩn Next.js 16, thêm `"type": "module"` vào `package.json`, sửa `viewAllLink='/gia-dung'` tại `app/(shop)/page.tsx:179`, và đồng bộ `CODEBASE_ATLAS.md` (`25` API routes), `srs_sdd_fe_shop.md`, `plan7.md`.

## [2026-12-06] - Plan 7: Dọn Admin khỏi `fe_didongviet_nextjs` & Nâng cấp Hạ tầng, Bảo mật, Config
- Xóa toàn bộ `src/app/admin/**`, `src/features/admin/**`, `src/components/layout/admin/**`, `src/app/api/admin/**`, `src/app/api/analytics/**`, `src/app/api/banners/upload/**`, link `/admin` ở `HeaderUserDropdown.tsx` và 4 file stub rỗng (`features/analytics`, `features/inventory`, `features/core`, `lib/api-client.ts`).
- Thay toàn bộ `react-icons` bằng `lucide-react` / inline SVG và bỏ `<Label asChild>` bọc `<Link>` trong `header.tsx`.
- Chuyển lockfile sang `pnpm-lock.yaml`, gỡ dependencies Admin & `ts-morph`, nâng minor an toàn (`next@^16.5`, `eslint-config-next@^16.5`, `react@^19.3`, `tailwindcss@^4.3`, `zustand@^5.1`, `lucide-react@^1.88`, `shadcn@^4.24`, `radix-ui@^1.8`, `@types/node@^24`), giữ `typescript@^5`; sửa `tsconfig.json`, đặt `@typescript-eslint/no-explicit-any: 'warn'`, thêm `REVALIDATE_SECRET` vào `.env.example`.
- Triển khai `src/middleware.ts` (`lib/auth-guard.ts`) bảo vệ `/profile/*` & `/checkout/*`, `api/auth/logout` gọi BE `POST /api/v1/auth/logout`, `POST /api/revalidate` (`lib/revalidate.ts`) kiểm tra `x-revalidate-secret`, kèm **8/8 Spec-locked Tests pass**.
- Cập nhật `google-login-callback.tsx` & `actions.ts` gửi raw `idToken` về BE `POST /api/v1/auth/google-login`, bỏ `any` trong `features/auth/`.
- Sửa các link 404 `/category/<slug>` trong `app/(shop)/page.tsx`, `ChatProductCard.tsx` và `useChatbot.ts`.

## [2026-12-06] - Plan 6: Chuyển giao & tối ưu 7 module Admin phức tạp sang `fe_didongviet_admin`
- Hoàn thiện 7 module quản trị phức tạp: `dashboard`, `analytics`, `products`, `inventory`, `orders`, `flashsales`, `banners`.
- Tích hợp biểu đồ `recharts`, xuất Excel `xlsx-js-style`, xuất PDF hóa đơn `html2pdf.js`.
- Bổ sung `BranchScopeContext`, helper ngày tháng `getVnTodayStr()` / `parseVnDateTimeLocal()`, và gắn đầy đủ 14 routes thật (`/`, `/analytics`, `/products`, `/inventory`, `/orders`, `/flashsales`, `/banners`, `/branch/:branchId/*`, kèm các module trước).
- Đảm bảo các file code < 300 dòng/file, 0 `any`, 0 `window.alert/confirm`; sau xử lý Review 6 (R1–R9): migrate ESLint 9 flat config (`eslint.config.js`), chuẩn hóa `toFlashSalePayload` (+07:00), đồng bộ `bannerSchema` & `CreateBannerDto`, phân trang server-side `/orders`, hỗ trợ RBAC `branch_manager` (kèm unwrap `/accounts/profile`), lọc `low-stock`/`old-stock` theo chi nhánh, map `topSales.images` ở `StockAnalyticsService` và đạt **11/11 Vitest files, 38/38 tests pass**.

## [2026-12-06] - Plan 4: Chuyển đổi Sales & Analytics sang NestJS cùng BranchScopeGuard & Bảo mật Tài chính
- Hoàn thiện chuyển đổi các module Sales & Analytics (`CartModule`, `VoucherModule`, `OrderModule`, `PaymentModule`, `AnalyticsModule`) sang `be_didongviet_nestjs`.
- Triển khai `BranchScopeGuard`, decorator `@ScopedBranchId` và phân quyền `AccountRole.BRANCH_MANAGER` (`assignedBranch`) cho quản lý chi nhánh.
- Áp dụng các bản vá bảo mật tài chính & concurrency: atomic stock deduction trong transaction, verify HMAC cho VNPay/MoMo, chống gian lận discount client-side, và index tối ưu hóa cho `Order` & `Account`.
- Unit tests & integration tests: **33/33 suites, 179/179 tests pass** (sau xử lý R1–R7: chặn thanh toán đơn hủy/trả, khóa nguyên tử `maxUsagePerUser` qua `VoucherUsage`, siết state machine `updateOrderToDelivered`, index `shippingAddress.phone`, dọn file upload return khi lỗi và đồng bộ docs).

## 2026-12-06 — Plan 3 (R1–R7): Xử lý phát hiện Review Plan 3
- Sửa `processReviewVideo`/`processReviewImages` dùng file tạm tránh FFmpeg ghi đè chính nó và mở rộng `MediaService.validateMagicBytes` (WebM/AVI/HEIC).
- Sửa `ProductAdminService.updateProduct` ghép variant theo `sku` và bọc cập nhật `Product` + `Inventory` trong MongoDB transaction.
- Bảo vệ `GET /api/v1/blogs?showAll=true` với `OptionalJwtGuard` (`ADMIN`/`STAFF`), ép lọc `isActive: true` cho public, bổ sung kiểm tra `parentCategory`/`branchId`, khai báo `BASE_URL`, bổ sung unit test (25 suites / 142 tests) và đồng bộ docs (`CODEBASE_ATLAS.md`, `DATABASE_DICTIONARY.md`, `srs_sdd_be.md`).

## 2026-12-06 — Plan 3: Migrate 10 Module Catalog, CMS & Fulfillment sang `be_didongviet_nestjs`
- Di dời và hiện thực hóa 10 module sang `be_didongviet_nestjs`: Catalog (`Category`, `Product`, `FlashSale`), CMS (`Banner`, `Blog`, `Contact`, `Review`), Fulfillment (`Branch`, `GHN`, `Inventory & StockReceipt`).
- Tích hợp `RevalidateService` (`CommonModule`) và helper tính giá discount.
- Cấu hình Aggregation pipeline (`$lookup`/`$facet`), Mongoose transaction tạo Product+Inventory / StockReceipt / Cancel, kiểm tra order ownership và chống upload malware bằng magic-bytes fileFilter.
- Cập nhật biến môi trường (`FE_SHOP_REVALIDATE_URL`, `REVALIDATE_SECRET`, `GHN_TOKEN`, `GHN_SHOP_ID`, `GHN_API_URL`).

## 2026-12-06 — Plan 5 (Review Fixes R1–R5) & Plan 5 Core
- Xử lý review Plan 5 (R1–R5): đồng bộ Accounts filter `all/active/deleted` & `VN_PHONE_REGEX`, chuẩn hóa ngày Voucher `Asia/Ho_Chi_Minh`, bọc `try/catch` chống unhandled rejection cho 9 modals, tách `VoucherHssvTiersField.tsx` (78 dòng), sửa layout `BlogTable` và đồng bộ docs; 15/15 Vitest tests pass.

## 2026-12-06 — Plan 5: Khởi tạo `fe_didongviet_admin` (React 19 + Vite 8) & Auth SPA
- Khởi tạo ứng dụng quản trị độc lập `fe_didongviet_admin/` với Vite 8, React 19, Tailwind CSS v4, shadcn/ui, TanStack Query, React Router 7 và Zod 4.
- Xây dựng HTTP client (`src/lib/http-client.ts`) với cơ chế single-flight token refresh chống deadlock/race condition khi expired access token.
- Xây dựng phân hệ xác thực quản trị (`src/features/auth/`: `LoginPage`, `useAdminAuthStore`, `ProtectedAdminRoute`) và Layout tiêu chuẩn (`AdminLayout`, `AdminHeader`, `AdminSidebar`, `sidebar-menu.config.ts`).
- Hoàn thành 7 module CRUD admin cơ bản: `accounts`, `categories`, `branches`, `vouchers`, `blogs`, `contacts`, `student-verifications`.
- Đảm bảo 14/14 Vitest tests pass.

## 2026-12-06 — Plan 2: Khởi tạo `be_didongviet_nestjs` & Domain Auth-User
- Khởi tạo app backend mới `be_didongviet_nestjs/` (NestJS 12 + Mongoose 9.13).
- Chuyển đổi và hiện thực hóa domain `auth-user` (`Account`, `Auth`, `StudentProfile`), các endpoint `/api/v1/auth/*`, `/api/v1/accounts/*`, `/api/v1/student-profile/*`.
- Hoàn thiện xử lý review Plan 2 (R1-R9: StudentProfile validation/$unset/voucher lookup, AdminUpdateAccountDto address transform, Session revocation, TTL & CORS hardening; 49/49 tests pass across 9 suites).
- Cấu hình `BaseRepository`, `JwtAuthGuard`/`RolesGuard`, `MediaService` và các unit/integration test bảo mật OAuth/Session/Upload.

## 2026-12-06 — Plan 1: Chuẩn hóa `.agents/`, gỡ `.clinerules/` & Baseline Docs
- Kích hoạt `.agents/project.json` (`initialized: true`, `packageManager: "pnpm"`, khai báo 4 apps `fe-shop`, `fe-admin`, `be-nestjs`, `be-express`, bật `codeGuards`).
- Tạo nhánh Git `dev` từ `main`; xóa `.clinerules/`, `.clineignore`, `flash.json` và `.next/` ở root.
- Đồng bộ `.agents/rules/project-context.md`, `stack-frontend-web.md` (`radix-nova`), `stack-backend-nestjs.md`.
- Dựng bộ tài liệu kiến trúc baseline: `SRS_SDD.md`, `srs_sdd/srs_sdd_be.md`, `srs_sdd/srs_sdd_fe_shop.md`, `srs_sdd/srs_sdd_fe_admin.md`, `DATABASE_DICTIONARY.md` (16 collections + 1 subschema), `CODEBASE_ATLAS.md`.
- Khởi tạo lộ trình 8 plans (`plan1.md` Done; `plan2.md`–`plan8.md` Draft) tối ưu cho thực thi bằng `Gemini 4 Hydrogen (Medium)`.
