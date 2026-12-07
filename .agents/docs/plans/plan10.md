# Plan 10: White-Label Đa Ngành Hàng (Hướng A) — Storefront `fe_didongviet_nextjs`

> Status: Done | Created: 2026-12-06 | Target Model: Gemini 4 Hydrogen (Medium) | Depends on: Plan 9

## 1. Overview & Affected Files

- **Mục tiêu:** Loại bỏ toàn bộ nội dung hardcode ngành hàng điện thoại & thương hiệu "Di Động Việt" khỏi `fe_didongviet_nextjs/`, biến Storefront thành template động đọc 100% từ `StoreSettings`, `HomeSection[]`, `Category` (tree, `seoContent`, `faqs`), `Product` (`specs[]`, `attributes`) và Chatbot đa ngành hàng để sẵn sàng triển khai cho bất kỳ shop nào.
- **Out of scope:** Không sửa `be_didongviet_nestjs/` và `fe_didongviet_admin/`.
- **Affected Files (`fe_didongviet_nextjs/`):**

| Path | Action | Lý do |
| :--- | :--- | :--- |
| `fe_didongviet_nextjs/src/app/layout.tsx`, `src/app/globals.css`, `src/features/settings/services/settings.service.ts` | add / edit | Inject `storeName`, `seoMetadata`, `faviconUrl`, `--color-brand-primary` / `--primary` động từ `GET /api/v1/settings/public` |
| `fe_didongviet_nextjs/src/components/layout/header.tsx`, `footer.tsx`, `src/app/(auth)/**/page.tsx` | edit | Thay chữ cứng `"Di Động Việt"`, hotline `1800.6018`, link `Trade-in` & metadata theo `StoreSettings` |
| `fe_didongviet_nextjs/src/app/(shop)/page.tsx`, `src/features/home/**`, `src/features/products/utils/product-filters.ts` | edit / delete | Xóa lọc cứng `filterIphoneProducts`/`filterSamsungProducts`; render trang chủ theo `HomeSection[]` từ BE; ẩn `FlashSaleSection` / `TradeInSection` theo feature flags |
| `fe_didongviet_nextjs/src/constants/category-menu.ts`, `menu.ts`, `src/app/(shop)/(category)/[categorySlug]/page.tsx`, `src/features/categories/**` | edit / delete | MegaMenu đọc cây `Category` từ BE; `BrandFilters` đọc từ `GET /products/brands`; `SeoContent` & `FaqSection` đọc từ `category.seoContent`/`faqs` thay cho `categorySeoData` tĩnh |
| `fe_didongviet_nextjs/src/features/products/**`, `cart/**`, `checkout/**`, `orders/**`, `profile/**`, `src/app/(shop)/(category)/trade-in/page.tsx` | edit | `ProductVariantPicker`, `ProductSpecs`, `CartItem`, `OrderDetailModal` render động theo `attributes` & `specs[]`; ẩn `/trade-in` và tab HSSV khi tắt feature flag |
| `fe_didongviet_nextjs/src/features/chatbot/server/*`, `src/app/api/chatbot/route.ts` | edit | Tổng quát hóa chatbot truy vấn `Category`/`brand`/từ khóa động từ catalog thực tế thay cho `cameraBrands`/`gamingBrands`/`batteryKeywords` |
| `.agents/docs/CODEBASE_ATLAS.md`, `srs_sdd/srs_sdd_fe_shop.md`, `SRS_SDD.md`, `CHANGELOG.md`, `README.md` | edit | Đồng bộ tài liệu cuối cùng chuẩn White-label |
| `be_didongviet_nestjs/` -> `be-nestjs-omnishop/`, `fe_didongviet_admin/` -> `fe-react-omnishop-admin/`, `fe_didongviet_nextjs/` -> `fe-nextjs-omnishop/`, `.agents/project.json`, `.agents/rules/project-context.md`, `*/package.json` | rename / edit | Đổi tên thư mục 3 app & cập nhật cấu hình đồng nhất sang OmniShop ở bước cuối |

## 2. Technical Approach

1. **White-Label Branding & Theme Injection:**
   - `settings.service.ts` gọi `GET /api/v1/settings/public` với `next: { revalidate: 300, tags: ['settings'] }` (khi Admin đổi cấu hình tại Plan 9, BE gọi `POST /api/revalidate` làm mới tag `'settings'` tức thì).
   - `RootLayout` sinh `generateMetadata()` từ `settings` và gắn CSS inline variable `--primary: ${settings.primaryColor}` (chỉ nhận mã màu hex/oklch hợp lệ đã sanitize). Đổi toàn bộ class `text-didongviet-red` / `bg-didongviet-red` sang semantic token `text-primary` / `bg-primary` / `brand-primary`.
2. **Dynamic Home, Category & Product UI:**
   - `src/app/(shop)/page.tsx` lặp qua `homeSections` trả về từ `GET /api/v1/home-sections` để render các `ProductSection` tương ứng (xóa bỏ hoàn toàn `product-filters.ts`).
   - `ProductVariantPicker` nhóm thuộc tính động theo keys của `category.variantAttributes` (fallback lấy keys từ `variant.attributes` hoặc `color/ram/rom`).
   - `ProductSpecs` render danh sách `product.specs` (`label` $\rightarrow$ `value`), nếu rỗng hiển thị Empty state gọn gàng.
3. **Generic Chatbot:**
   - Cache `categories`, `brands` và `products` từ BE (TTL 5 phút).
   - Phân tích intent tìm kiếm theo `categories` + `brands` thực tế trong DB, khoảng giá, và từ khóa mô tả sản phẩm (hoặc gọi Gemini/OpenAI kèm danh sách category/product tóm tắt nếu có API key cấu hình trong `.env`).

## 3. Implementation Tasks (Checklist)

- [x] T1: `src/features/settings/services/settings.service.ts`, `src/app/layout.tsx`, `src/app/globals.css`, `src/components/layout/header.tsx`, `footer.tsx` - Tạo fetcher `getPublicSettings()` (`tags: ['settings']`), cập nhật `RootLayout` `generateMetadata` & CSS `--primary`/`--color-brand-primary` (thay `--color-didongviet-red` trên toàn bộ components), đưa logo/tên shop/hotline vào `Header` & `Footer` - Tiêu chí: đổi tên & màu shop ở Admin tự động cập nhật Storefront sau revalidate - Depends on: none
- [x] T2: `src/app/(shop)/page.tsx`, `src/features/home/**`, `src/features/products/utils/product-filters.ts` - Thay trang chủ dùng `HomeSection[]` động từ BE (`tags: ['home-sections', 'products']`), xóa `product-filters.ts`, ẩn `FlashSaleSection` / `TradeInSection` khi `!enableFlashSale` / `!enableTradeIn` - Tiêu chí: `pnpm typecheck` pass - Depends on: T1
- [x] T3: `src/constants/category-menu.ts`, `menu.ts`, `src/app/(shop)/(category)/[categorySlug]/page.tsx`, `src/features/categories/**` - Chuyển MegaMenu sang cây `Category` động từ BE; thay `fetchAllProductsForBrands` bằng `GET /products/brands`; đọc `seoTitle`/`seoContent`/`faqs` từ DB và xóa data SEO điện thoại tĩnh; xóa `category-menu.ts` nếu không còn dùng - Tiêu chí: mỗi file `< 260` dòng, `pnpm typecheck` pass - Depends on: T1
- [x] T4: `src/features/products/**`, `src/features/cart/**`, `src/features/orders/**`, `src/app/(shop)/(category)/trade-in/page.tsx`, `src/features/profile/**` - **[Spec-locked Test]** Cập nhật `ProductVariantPicker`, `ProductSpecs`, `CartItem`, `OrderCard`/`OrderDetailModal` hiển thị `attributes` & `specs` động (test render cả sản phẩm Áo `{ Màu: 'Đen', Size: 'L' }` lẫn Điện thoại); trả `notFound()` hoặc redirect `/` ở `/trade-in` khi `!enableTradeIn`; ẩn tab HSSV khi `!enableStudentVerification` - Tiêu chí: unit test `variant-attributes.spec.ts` pass - Depends on: T2, T3
- [x] T5: `src/features/chatbot/server/*`, `src/app/api/chatbot/route.ts`, `src/components/chatbot/*` - Tổng quát hóa chatbot: bỏ `cameraBrands`/`gamingBrands`/`batteryKeywords`, khớp ý định theo `Category` & `brand` động từ DB + tên shop từ `StoreSettings`; ẩn `ChatbotWidget` khi `!enableChatbot` - Tiêu chí: `chatbot-matcher.spec.ts` pass với catalog mỹ phẩm/thời trang giả lập - Depends on: T1
- [x] T6: Verify tổng thể Plan 10 & Independent Review Gate - Kiểm tra grep không còn chuỗi hardcode `"Di Động Việt"` hay `didongviet-red` trong `fe_didongviet_nextjs/src/`; chạy `pnpm lint && pnpm typecheck && pnpm test && pnpm build` tại `fe_didongviet_nextjs/`; chạy Reviewer Gate (`hydrogen-high`); cập nhật `.agents/docs/*` và `README.md` chuẩn 8 phần (`readme-spec.md`) - Depends on: T4, T5
- [x] T7: Đổi tên thư mục sang OmniShop & đồng bộ cấu hình/GitHub - Dùng `git mv` đổi `be_didongviet_nestjs` -> `be-nestjs-omnishop`, `fe_didongviet_admin` -> `fe-react-omnishop-admin`, `fe_didongviet_nextjs` -> `fe-nextjs-omnishop` (tùy chọn archive/xóa `be_didongviet_expressjs` nếu user xác nhận); cập nhật `apps[].path` trong `.agents/project.json`, `.agents/rules/project-context.md`, `name` trong `package.json` của 3 app, `README.md` và `.agents/docs/*`; chạy lại `pnpm lint && pnpm typecheck && pnpm build` trên cả 3 thư mục mới; nếu đổi tên repo GitHub sang `OmniShop` thì cập nhật `git remote set-url origin <url-mới>` trước khi `git push` - Depends on: T6

## 4. Verification & Testing

- Lệnh kiểm chứng trong `fe_didongviet_nextjs/`:
  - `pnpm lint` (`no-explicit-any: 'error'`)
  - `pnpm typecheck`
  - `pnpm test`
  - `pnpm build`
- `[Spec-locked Test]` & E2E:
  - Chuyển `StoreSettings` sang shop Thời trang (tắt `enableTradeIn`, tắt `enableStudentVerification`, tắt `multiBranchEnabled`, đổi `primaryColor`) $\rightarrow$ trang chủ, menu, trang chi tiết sản phẩm, giỏ hàng, checkout và chatbot hoạt động trơn tru không dính chữ "Di Động Việt" hay RAM/ROM.

## 5. Risks & Rollback

- **Rủi ro:** Các class Tailwind `text-didongviet-red` / `bg-didongviet-red` rải rác nhiều file. *Giảm thiểu:* Grep 100% chuỗi `didongviet` toàn bộ `fe_didongviet_nextjs/src/` ở T1 và T6 trước khi `pnpm build`.
- **Rollback:** Plan 10 thực thi sau khi Plan 8 đã ổn định trên nhánh `dev`; giữ tag/commit mốc cuối Plan 8 làm điểm rollback nếu cần bản riêng cho Di Động Việt.

## Changelog

- 2026-12-06: Khởi tạo `plan10.md` — Chuyển đổi Storefront Next.js sang White-label đa ngành hàng (Hướng A).
- 2026-12-06: Bổ sung `T7` đổi tên thư mục 3 app (`be-nestjs-omnishop`, `fe-react-omnishop-admin`, `fe-nextjs-omnishop`), đồng bộ `.agents/project.json` và hướng dẫn cập nhật remote GitHub.

## Execution Log

- **2026-12-08:** Hoàn tất `T1`–`T7` (`Status: Done`).
  - Xử lý 4 blockers từ Independent Review vòng 1 (`formatVariantLabel` + `selectedAttributes` xuyên suốt Cart/Checkout/Order, `chatbot-cache.ts` `limit=100` & flatten `Category.children[]`, kiểm soát `enableTradeIn`/`enableStudentVerification` trên Product/Profile, dọn sạch chuỗi `"DI ĐỘNG VIỆT"`/`"DĐV"`/`didongviet` và cập nhật `package.json` `"test": "node --test src/__tests__/*"`).
  - Independent Review vòng 2 (`Gemini 4 Hydrogen - High`) trả về **`APPROVED`**.
  - Đổi tên `be_didongviet_nestjs` -> `be-nestjs-omnishop`, `fe_didongviet_admin` -> `fe-react-omnishop-admin`, `fe_didongviet_nextjs` -> `fe-nextjs-omnishop` (giữ `be_didongviet_expressjs` nguyên trạng); cả 3 app pass `lint`, `typecheck`, `build` (và `17/17` tests trên `fe-nextjs-omnishop`).
- **2026-12-08 (Fix Review 10 `R1`–`R5`):**
  - `R1`, `R2`: Bọc `resolveImageUrl` cho `logoUrl`/`faviconUrl` ở `settings.service.ts`; chuyển `contact/page.tsx` sang `getPublicSettings()`; đổi các CTA `/dien-thoai` về `/`; bỏ `'tìm điện thoại'` & preset điện thoại ở `useChatbot.ts`.
  - `R4`, `R5`: Dọn sạch copy/nhãn `D.Member`, `máy`, `Pro Max`/`Ultra`, `thiết bị di động`, fallback `'dien-thoai'` và `PartnerLogos` hardcode; bổ sung `section-products.ts` + `getCategoryProducts()` trên `(shop)/page.tsx` hỗ trợ danh mục con.
  - `R3` & Verify: Bổ sung `white-label-regressions.spec.ts` (`20/20` tests pass, `lint`, `typecheck`, `build` pass trên `fe-nextjs-omnishop`); Independent Reviewer (`Gemini 4 Hydrogen - High`) trả về **`APPROVED`**; đồng bộ tên thư mục 3 app mới trên toàn bộ docs (`.agents/docs/*`, `project-context.md`, `README.md`).
