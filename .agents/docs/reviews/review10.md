# Review 10: White-Label Đa Ngành Hàng (Hướng A) — Storefront `fe-nextjs-omnishop` & Đổi Tên 3 App OmniShop

> Plan: .agents/docs/plans/plan10.md | Reviewed: 2026-12-08 | Base: 0cc9f10..5683f06 (nhánh `dev`) | Verdict: Request changes

## 1. Tóm tắt

- Toàn bộ 3 ứng dụng sau đổi tên (`fe-nextjs-omnishop`, `fe-react-omnishop-admin`, `be-nestjs-omnishop`) đều pass `lint`, `typecheck`, `test` và `build` (`17/17`, `45/45` và `195/195` tests).
- Kiến trúc White-label cốt lõi trên Storefront đã hình thành rõ: `settings.service.ts` inject CSS `--primary` (có sanitize `HEX`/`OKLCH`), `HomeSection[]` động, MegaMenu cây `Category`, `GET /api/v1/products/brands`, `variant-attributes.ts` hỗ trợ `attributes` & `specs[]` động, và `chatbot-matcher.ts` khớp catalog đa ngành.
- Tuy nhiên vẫn còn **3 vấn đề mức Major** và **2 vấn đề mức Minor** cần xử lý trước khi Approve: thiếu `resolveImageUrl` cho `logoUrl`/`faviconUrl`, còn link `/dien-thoai`, trang `/contact` và `useChatbot.ts` hardcode ngành điện thoại/Di Động Việt, và bộ tài liệu sống (`.agents/docs/*`, `README.md`) chưa đồng bộ tên thư mục mới ở nhiều chỗ.

## 2. Đối chiếu với Plan

| Task | Trạng thái | Ghi chú |
| :--- | :--- | :--- |
| T1 (`settings.service`, `RootLayout`, `globals.css`, `Header`, `Footer`) | Thiếu một phần | `RootLayout`, `Header`, `Footer` và thay `didongviet-red` bằng `--primary` đạt; nhưng `logoUrl`/`faviconUrl` chưa qua `resolveImageUrl`, và `app/(shop)/contact/page.tsx` đã sửa tên `OmniShop` nhưng chưa đọc `StoreSettings` (vẫn cứng `1800.6018` và địa chỉ cũ). |
| T2 (`(shop)/page.tsx`, `features/home/**`, xóa `product-filters.ts`) | Đạt | Đã xóa `product-filters.ts`, trang chủ render theo `HomeSection[]` và ẩn `FlashSaleSection` / `TradeInSection` theo feature flags. Lưu ý nhỏ ở `filterProductsForSection` (xem `R5`). |
| T3 (MegaMenu động, `GET /products/brands`, xóa `category-menu.ts`/`menu.ts`/`category-seo.ts`) | Đạt | Đã xóa `category-menu.ts`, `menu.ts`, `category-seo.ts`; MegaMenu đọc cây `Category`, `BrandFilters` gọi `GET /products/brands`, các file `features/categories/` & `[categorySlug]/page.tsx` đều `< 260` dòng. |
| T4 (`variant-attributes.ts`, `ProductVariantPicker`, `ProductSpecs`, `Cart`, `Order`, `/trade-in`, HSSV) | Đạt | Hỗ trợ `attributes` động (`{ Màu, Size }`) và `specs[]` xuyên suốt Product/Cart/Checkout/Order; `/trade-in` trả `notFound()` khi `!enableTradeIn`; ẩn tab HSSV khi `!enableStudentVerification`; `variant-attributes.spec.ts` (3 tests) pass. |
| T5 (Chatbot đa ngành & ẩn `ChatbotWidget`) | Thiếu một phần | `chatbot-cache.ts`, `chatbot-faq.ts`, `chatbot-matcher.ts`, `chatbot-parser.ts` và `chatbot-matcher.spec.ts` (3 tests) đạt; `ShopLayout` ẩn `ChatbotWidget` khi `!enableChatbot`; nhưng client `useChatbot.ts` vẫn giữ preset & ghép chuỗi `'tìm điện thoại ...'` (`R2`). |
| T6 (Grep dọn hardcode, verify & cập nhật docs) | Thiếu một phần | `lint`, `typecheck`, `test`, `build` pass; không còn `didongviet-red` hay `"Di Động Việt"` trong `fe-nextjs-omnishop/src/`, nhưng còn nhiều link `/dien-thoai`, `D.Member`, `1800.6018` và thiếu đồng bộ docs (`R2`, `R3`, `R4`). |
| T7 (Đổi tên 3 app & verify tổng thể) | Thiếu một phần | Đã `git mv` sang `be-nestjs-omnishop`, `fe-react-omnishop-admin`, `fe-nextjs-omnishop`, cập nhật `package.json`, `.agents/project.json` và verify pass trên cả 3 thư mục mới; nhưng các file docs chưa cập nhật hết đường dẫn mới (`R3`). |

- **File ngoài phạm vi / Deviations:**
  - Các commit `5f17454`, `4dff730`, `1534833` đã xóa 3 file tài liệu root (`SCRIPT_VIDEO_DEMO.md`, `TESTCASES.md`, `cautruc_thumuc.md`) không nằm trong bảng Affected Files của `plan10.md`.
  - Working tree hiện có 1 thay đổi chưa commit ngoài phạm vi Plan 10: `.agents/docs/reviews/review9.md`.

## 3. Phát hiện

| ID | Mức độ | Vị trí (`path:line`) | Vấn đề | Hướng xử lý |
| :--- | :--- | :--- | :--- | :--- |
| R1 | **Major** | `fe-nextjs-omnishop/src/features/settings/services/settings.service.ts:70-74`, `fe-nextjs-omnishop/src/app/layout.tsx:25`, `fe-nextjs-omnishop/src/components/layout/header.tsx:187` | `be-nestjs-omnishop` (`settings.service.ts:126`) lưu `logoUrl` / `faviconUrl` dạng path tương đối `/uploads/settings/...` khi Admin upload ảnh, nhưng `getPublicSettings()` trả thẳng giá trị mà không gọi `resolveImageUrl()`. Kết quả là Storefront request ảnh tại origin `:3000/uploads/...` và bị 404. | Chuẩn hóa `logoUrl` và `faviconUrl` qua `resolveImageUrl()` (khi non-empty) trong `getPublicSettings()` tại `settings.service.ts` (giữ `'/favicon.ico'` làm fallback mặc định ở `RootLayout`). |
| R2 | **Major** | `fe-nextjs-omnishop/src/features/cart/components/CartEmptyState.tsx:16`, `fe-nextjs-omnishop/src/app/(shop)/cart/page.tsx:143`, `fe-nextjs-omnishop/src/features/home/components/RecommendedSection.tsx:42`, `fe-nextjs-omnishop/src/app/(shop)/contact/page.tsx:7-86`, `fe-nextjs-omnishop/src/components/chatbot/useChatbot.ts:45-55, 231` | (1) Các CTA mua sắm (`CartEmptyState`, `cart/page.tsx`, `RecommendedSection`) trỏ cứng `href='/dien-thoai'`, dẫn tới danh mục trống ở shop thời trang/mỹ phẩm. (2) `contact/page.tsx` không đọc `getPublicSettings()`, vẫn hardcode `OmniShop`, `1800.6018`, `support@omnishop.vn`, địa chỉ cũ Di Động Việt (`75 Nguyễn Bỉnh Khiêm...`) và link `/he-thong-cua-hang` không tồn tại. (3) `useChatbot.ts:231` gửi chuỗi cứng `'tìm điện thoại ...'` và `BUTTON_TO_KEYWORD` giữ preset điện thoại (`Chụp ảnh đẹp`, `Pin trâu`, `Màn hình gập thời thượng`, `Máy cũ`). | Đổi các CTA `/dien-thoai` sang `/search` hoặc `/`; chuyển `contact/page.tsx` sang đọc `getPublicSettings()` (tương tự `Header`/`Footer`) và bỏ địa chỉ/route cũ; bỏ `'tìm điện thoại'` ở `useChatbot.ts:231` và đồng bộ `BUTTON_TO_KEYWORD` trung tính theo ngành hàng. |
| R3 | **Major** | `.agents/docs/CODEBASE_ATLAS.md:7-32`, `.agents/docs/SRS_SDD.md:3,14-27,83,99`, `.agents/docs/srs_sdd/srs_sdd_be.md:1-3,29`, `.agents/docs/srs_sdd/srs_sdd_fe_shop.md:11`, `.agents/docs/srs_sdd/srs_sdd_fe_admin.md:1-3`, `.agents/docs/DATABASE_DICTIONARY.md:13-28`, `.agents/rules/project-context.md:13,37`, `README.md:69,168,198,206,218,285,334` | Sau T7 đổi tên 3 app sang `be-nestjs-omnishop`, `fe-react-omnishop-admin`, `fe-nextjs-omnishop`, nhiều tài liệu kiến trúc và `README.md` vẫn giữ tên thư mục cũ (`be_didongviet_nestjs`, `fe_didongviet_nextjs`, `fe_didongviet_admin`), mô tả chuỗi bán lẻ điện thoại, token `--color-didongviet-red`, seed command `cd be_didongviet_expressjs`, `admin@didongviet.vn` và `"chuỗi cửa hàng Di Động Việt"`. | Chạy đồng bộ docs cập nhật toàn bộ đường dẫn thư mục sang tên OmniShop mới ở `CODEBASE_ATLAS.md`, `SRS_SDD.md`, `srs_sdd/*.md`, `DATABASE_DICTIONARY.md`; cập nhật `project-context.md` & `README.md` bỏ thông tin Di Động Việt cũ. |
| R4 | **Minor** | `fe-nextjs-omnishop/src/features/products/components/ProductFAQ.tsx:20,38,41-42`, `ProductInfo.tsx:64,104`, `ProductDescription.tsx:63-64,113`, `ProductCard.tsx:22-26,42-60,118`, `ProductGrid.tsx:36,60,75,135`, `FlashSaleSection.tsx:143,214,225`, `RecommendedSection.tsx:75,134`, `CustomerGallery.tsx:20,32`, `PromoBanners.tsx:80,159-203`, `cart-seo.ts:5,11-17`, `profile/vouchers/page.tsx:66`, `OrderDetailModal.tsx:174`, `BrandFilters.tsx:19-22,47`, `app/(auth)/login/page.tsx:6`, `app/(auth)/signup/page.tsx:6` | Còn nhiều copy/badge mang dấu vết Di Động Việt & ngành điện thoại (`D.Member`, `1800.6018`, `máy`, `MÁY CŨ (LIKE NEW)`, `Pro Max`/`Ultra`, `"camera độ phân giải sắc nét, pin dung lượng lớn"`, `"thiết bị di động"`, fallback `catSlug = 'dien-thoai'`, special-case `Apple`/`Samsung` trên card/filter). | Chuẩn hóa copy trung tính (`Thành viên`, `sản phẩm`, `Đã qua sử dụng`, mô tả SEO chung), lấy `storeName`/`hotline` từ `StoreSettings` cho `ProductFAQ`, đổi fallback `catSlug` sang `'san-pham'` (hoặc link `/search?q=...` khi thiếu category slug) và bỏ điều kiện `Pro Max`/`Ultra` khỏi `isBestSeller`. |
| R5 | **Minor** | `fe-nextjs-omnishop/src/app/(shop)/page.tsx:47-79, 108-113` | `filterProductsForSection` chỉ duyệt tối đa `getHomeProducts(100)` và so sánh trực tiếp `prodCatId === sectionCatId`, nên sẽ bỏ sót sản phẩm nếu shop có `> 100` sản phẩm hoặc `HomeSection` gắn vào danh mục cha trong khi sản phẩm thuộc danh mục con. | Mở rộng helper gom `children[]` của `section.category` (tương tự `CategoriesMegaMenu.tsx:48-58`) hoặc gọi API `/products?category=...&limit=...` theo từng section active để không bị giới hạn 100 sản phẩm toàn shop. |

## 4. Kết quả Verification

| Lệnh | Kết quả | Khớp với báo cáo Executor? |
| :--- | :--- | :--- |
| `cd fe-nextjs-omnishop && pnpm lint` | Pass (exit 0, chỉ còn warnings `@next/next/no-img-element`, `no-unused-vars` từ code cũ; 0 errors) | Khớp |
| `cd fe-nextjs-omnishop && pnpm typecheck` | Pass (exit 0) | Khớp |
| `cd fe-nextjs-omnishop && pnpm test` | Pass (`17/17` tests across `5` suites, 0 skipped) | Khớp |
| `cd fe-nextjs-omnishop && pnpm build` | Pass (exit 0, `42/42` routes compiled/prerendered) | Khớp |
| `cd fe-react-omnishop-admin && pnpm lint && pnpm typecheck && pnpm test && pnpm build` | Pass (0 lint errors/warnings, `45/45` Vitest tests across `13` files, Vite build `3.88s`) | Khớp |
| `cd be-nestjs-omnishop && pnpm lint && pnpm typecheck && pnpm test && pnpm build` | Pass (`195/195` Jest tests across `38` suites, `nest build` exit 0) | Khớp |
| Grep `didongviet` / `"Di Động Việt"` / `"DĐV"` trong `fe-nextjs-omnishop/src/` | 0 kết quả khớp (chỉ còn `1800.6018` mặc định và `D.Member` / `dien-thoai` ghi nhận tại `R2`, `R4`) | Khớp một phần |

## 5. Kiểm tra Tài liệu

- `SRS_SDD.md`: **Chưa đồng bộ đủ** — Đã thêm dòng lịch sử Plan 10 ở mục 5, nhưng mục 1–4 (`Topology`, `env`, `RBAC`, `Sequence Diagram`, `Coverage`) vẫn dùng tên thư mục cũ `fe_didongviet_nextjs`, `fe_didongviet_admin`, `be_didongviet_nestjs`.
- `DATABASE_DICTIONARY.md`: **Chưa đồng bộ đủ** — Cột tham chiếu file ở bảng collection (dòng 13–28) vẫn trỏ `be_didongviet_nestjs/...` và dòng 15 ghi `"ưu đãi D.Member"`.
- `CODEBASE_ATLAS.md`: **Chưa đồng bộ đủ** — Mục 2 & 3 đã đổi sang `fe-nextjs-omnishop/` và `fe-react-omnishop-admin/`, nhưng mục 1 (dòng 7–32) toàn bộ vẫn ghi `be_didongviet_nestjs/...`.
- `CHANGELOG.md`: **Đã đồng bộ** — Đã ghi nhận đầy đủ Plan 10 (`T1`–`T7`) và kết quả verify.
- `srs_sdd/srs_sdd_fe_shop.md`, `srs_sdd_be.md`, `srs_sdd_fe_admin.md`: `srs_sdd_fe_shop.md` đã cập nhật tiêu đề & mục Plan 10 nhưng còn `fe_didongviet_nextjs` ở mục Plan 7–8; `srs_sdd_be.md` và `srs_sdd_fe_admin.md` vẫn giữ tên thư mục cũ.

## 6. Open Questions

- Chưa chạy E2E runtime kết nối MongoDB + Backend thật để kiểm chứng luồng Admin đổi `StoreSettings` (upload logo, đổi màu, tắt `enableTradeIn`/`enableStudentVerification`) $\rightarrow$ webhook `POST /api/revalidate` làm mới Storefront tức thì (chỉ kiểm chứng tĩnh qua code & build).
- `.agents/docs/reviews/review9.md` đang có thay đổi chưa commit trong working tree (`git status`); cần xác nhận giữ/commit trước khi đóng chặng sửa Plan 10.

## 7. Verdict & Bước tiếp theo

- **Verdict:** **Request changes** (do còn 3 Major: `R1`, `R2`, `R3`).
- **Bước tiếp theo:** Chạy `/fix` (hoặc `/act` bổ sung trên `plan10.md`) để xử lý các finding `R1`–`R5`, chạy lại verification cho `fe-nextjs-omnishop` và đồng bộ tài liệu trước khi chốt review vòng 2.

## Round 2 - 2026-12-08

> Reviewed: 2026-12-08 | Base: `742bcc6` (nhánh `dev`) | Verdict: **Approve**

### 1. Tóm tắt

- Toàn bộ **5 phát hiện (3 Major `R1`–`R3`, 2 Minor `R4`–`R5`)** từ Round 1 đã được xử lý đầy đủ tại commit `742bcc6` mà không phát sinh lỗi hồi quy.
- Toàn bộ kiểm chứng trên `fe-nextjs-omnishop` sau sửa đổi đều pass: `pnpm lint` (`0` errors), `pnpm typecheck`, `pnpm test` (**20/20** tests across `6` suites, 0 skipped), `pnpm build` (**42/42** routes compiled/prerendered); không có `any`, `@ts-ignore`/`@ts-expect-error`, `console.log` hay file code tự viết vượt `300` dòng (file > 300 dòng duy nhất là `src/components/ui/sidebar.tsx` của shadcn).
- Bộ tài liệu sống (`.agents/docs/*`, `.agents/rules/project-context.md`, `README.md`) đã đồng bộ tên 3 app OmniShop và phản ánh chính xác thay đổi Plan 10.

### 2. Đối chiếu xử lý Findings (R1–R5)

| ID | Mức độ | Trạng thái | Kiểm chứng thực tế |
| :--- | :--- | :--- | :--- |
| **R1** | Major | **Fixed** | `fe-nextjs-omnishop/src/features/settings/services/settings.service.ts:71-78` trim và bọc `resolveImageUrl()` cho `logoUrl` & `faviconUrl` khi non-empty (giữ `''` khi rỗng); `src/__tests__/white-label-regressions.spec.ts:8-60` kiểm chứng cả URL tương đối `/uploads/settings/...`, URL tuyệt đối và `sanitizeCssColor` chặn CSS injection. |
| **R2** | Major | **Fixed** | (1) Các CTA ở `CartEmptyState.tsx:16`, `cart/page.tsx:143`, `RecommendedSection.tsx:42` đã trỏ về `/`. (2) `app/(shop)/contact/page.tsx:9-96` chuyển sang RSC đọc `getPublicSettings()`, bỏ địa chỉ cũ và link `/he-thong-cua-hang`. (3) `components/chatbot/useChatbot.ts:45-50, 222-231` đã bỏ `'tìm điện thoại ...'` và dùng `BUTTON_TO_KEYWORD` trung tính theo ngành hàng. |
| **R3** | Major | **Fixed** | Đã đồng bộ tên thư mục `be-nestjs-omnishop`, `fe-react-omnishop-admin`, `fe-nextjs-omnishop` và ngữ cảnh White-label trên `CODEBASE_ATLAS.md`, `SRS_SDD.md`, `DATABASE_DICTIONARY.md`, `srs_sdd/srs_sdd_*.md`, `project-context.md` và `README.md` (các tham chiếu `be_didongviet_expressjs` còn lại đúng với thư mục legacy hiện hữu trong `project.json:83-94`). |
| **R4** | Minor | **Fixed** | Đã gỡ copy/nhãn `D.Member`, `MÁY CŨ (LIKE NEW)`, `máy`, `Pro Max`/`Ultra`, `thiết bị di động`, special-case `Apple`/`Samsung` và `PartnerLogos` fallback cứng; truyền `storeName`/`hotline` vào `ProductFAQ.tsx:16-52`; chuyển fallback `catSlug` sang `'san-pham'` (và `'search'` ở `ProductBreadcrumb.tsx:66`), tương thích với `[categorySlug]/[productSlug]/page.tsx:44-46` vốn resolve theo `productSlug`. |
| **R5** | Minor | **Fixed** | Bổ sung `features/home/utils/section-products.ts:4-89` (`collectDescendantCategoryIds`, `filterProductsForSection`) hỗ trợ cây `children[]` lẫn `parentCategory`, kết hợp `app/(shop)/page.tsx:83-106` gọi `getCategoryProducts()` theo từng active section (trên BE `product-public.service.ts:72-78` đã truy vấn `{ $or: [{ _id: category._id }, { ancestors: category._id }] }`) và test hồi quy tại `white-label-regressions.spec.ts:62-103`. |

### 3. Kết quả Verification (Round 2)

| Lệnh | Kết quả | Khớp với báo cáo Executor (`plan10.md:74`)? |
| :--- | :--- | :--- |
| `cd fe-nextjs-omnishop && pnpm lint` | **PASS** (exit 0, 0 errors; chỉ còn warnings `@next/next/no-img-element`, `no-unused-vars`, `no-location-assign-relative-destination` ở code cũ) | Khớp |
| `cd fe-nextjs-omnishop && pnpm typecheck` | **PASS** (exit 0) | Khớp |
| `cd fe-nextjs-omnishop && pnpm test` | **PASS** (`20/20` tests across `6` suites, 0 skipped, 0 failed) | Khớp |
| `cd fe-nextjs-omnishop && pnpm build` | **PASS** (exit 0, `42/42` routes compiled/prerendered) | Khớp |
| Quét tĩnh (`any`, `@ts-ignore`, `console.log`, `wc -l > 300`) | **PASS** (`0` matches `any`/`@ts-ignore`/`console.log`; chỉ `sidebar.tsx` 702 dòng thuộc shadcn primitive) | Khớp |

### 4. Kiểm tra Tài liệu & Ghi chú không chặn duyệt (Non-blocking)

- **Tài liệu:** `SRS_SDD.md`, `CODEBASE_ATLAS.md`, `DATABASE_DICTIONARY.md`, `srs_sdd/*.md`, `CHANGELOG.md`, `plan10.md`, `project-context.md` và `README.md` đã đồng bộ khớp với commit `742bcc6`.
- **Ghi chú tồn đọng không chặn duyệt (Non-blocking):**
  - `DEFAULT_PUBLIC_SETTINGS.hotline` (`settings.service.ts:30`) và `CONTACT_INFO.hotline` (`constants/contact.ts:2`) vẫn giữ giá trị fallback `'1800.6018'` khi Admin chưa cấu hình hotline; `useChatbot.ts:220` còn chuỗi `'tin công nghệ mới nhất'` khi bấm `'Xem thêm tin tức'`.
  - Working tree vẫn còn 1 file sửa chưa commit ngoài phạm vi Plan 10: `.agents/docs/reviews/review9.md` (Round 2 của Plan 9).
  - Chưa chạy E2E runtime nối MongoDB + Backend thật cho luồng Admin đổi `StoreSettings` $\rightarrow$ webhook `POST /api/revalidate`.

### 5. Verdict & Bước tiếp theo

- **Verdict:** **Approve** (`0` Blocker, `0` Major, `0` Minor).
- **Bước tiếp theo:** Plan 10 đã đạt chuẩn đóng; có thể commit/xử lý file `.agents/docs/reviews/review9.md` đang sửa dở trong working tree nếu cần giữ sạch git status, và kết thúc chặng White-label OmniShop.
