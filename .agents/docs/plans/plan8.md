# Plan 8: Tối Ưu Storefront `fe_didongviet_nextjs` (RSC, SEO Metadata, Diệt `any` & Tách File > 300 Dòng)

> Status: Done | Created: 2026-12-06 | Target Model: Gemini 4 Hydrogen (Medium) | Depends on: Plan 7

## 1. Overview & Affected Files

- **Mục tiêu:** Đưa toàn bộ Storefront `fe_didongviet_nextjs/` đạt 100% chuẩn `.agents/` (`stack-frontend-web.md`, `stack-typescript.md`, `create-nextjs-feature`): chuyển các trang public `(shop)` sang Server Components (RSC) + `generateMetadata` + `<Suspense>`, loại bỏ toàn bộ **440 chỗ dùng `any`**, khóa ESLint `@typescript-eslint/no-explicit-any: 'error'`, thay thế nốt `window.alert/confirm` trong `(shop)`, và tách toàn bộ **14 file Storefront vượt 300 dòng** xuống `< 250–300` dòng.
- **Out of scope:** Không chạm `be_didongviet_nestjs/` và `fe_didongviet_admin/`.
- **Affected Files (Track sở hữu độc quyền `fe_didongviet_nextjs/`):**

| Track | Path | Action | Lý do |
| :--- | :--- | :--- | :--- |
| **Types & Core** | `fe_didongviet_nextjs/src/types/*.d.ts`, `src/lib/*`, `src/features/home/services/*`, `categories/services/*`, `products/services/*`, `blogs/services/*` | add / edit | Chuẩn hóa interfaces (diệt `any`), chuyển `*-actions.ts` public thành `services/` RSC hỗ trợ `next: { revalidate, tags }` |
| **Public RSC & SEO** | `src/app/(shop)/page.tsx`, `(category)/[categorySlug]/page.tsx`, `(category)/[categorySlug]/[productSlug]/page.tsx`, `blogs/**`, `vouchers/page.tsx`, `trade-in/page.tsx`, `contact/page.tsx` | edit | Bỏ `"use client"` khỏi `page.tsx`, thêm `generateMetadata` + `<Suspense>`, đẩy tương tác xuống component lá (`*Client.tsx`); tách `trade-in` (550 dòng), `contact` (327 dòng), `ProductSection` (330 dòng) |
| **Product Detail** | `fe_didongviet_nextjs/src/features/products/**` | edit | Tách `ProductInfo.tsx` (417 dòng) & `ProductReviews.tsx` (353 dòng) `< 250` dòng; bỏ 17+ `any` |
| **Cart & Checkout** | `fe_didongviet_nextjs/src/app/(shop)/cart/page.tsx`, `checkout/**`, `src/features/cart/**`, `src/features/checkout/**` | edit | Tách `cart/page.tsx` (754), `useCheckoutState.ts` (669), `CartItem.tsx` (515), `useCheckout.ts` (468), `checkout/page.tsx` (359), `AddressModal.tsx` (335); bỏ `window.alert/confirm` (`cart/page:202`, `CartItem:44`), diệt `any` |
| **Profile & Orders** | `fe_didongviet_nextjs/src/app/(shop)/profile/**`, `src/features/profile/**`, `src/features/orders/**` | edit | Tách `StudentProfileTab.tsx` (359), `useInfo.ts` (320); bỏ `window.alert/confirm` (`profile/layout:64..92`, `useInfo:136`), diệt `any` |
| **Chatbot & Lint Lock** | `fe_didongviet_nextjs/src/app/api/chatbot/route.ts`, `src/components/chatbot/*`, `eslint.config.mjs` | edit | Tách `api/chatbot/route.ts` (391 dòng, 22 chỗ `any`) thành `intent-parser.ts`, `product-matcher.ts`, `faq-responses.ts`; khóa `@typescript-eslint/no-explicit-any: 'error'` |
| **Docs** | `.agents/docs/CODEBASE_ATLAS.md`, `srs_sdd/srs_sdd_fe_shop.md`, `SRS_SDD.md`, `CHANGELOG.md` | edit | Đồng bộ docs cuối toàn bộ lộ trình |

## 2. Technical Approach

1. **RSC First & On-Demand Revalidation:**
   - Tạo `services/` cho `home`, `categories`, `products`, `blogs`, `vouchers` dùng `fetch(..., { next: { revalidate: 300, tags: [...] } })` để trang chủ, trang danh mục, trang chi tiết sản phẩm và blog render HTML trực tiếp trên server (tối ưu LCP & SEO), kết hợp webhook `POST /api/revalidate` đã dựng ở Plan 7.
   - Bọc các khối tải dữ liệu phụ (ví dụ `RelatedProducts`, `ProductReviews`, `FlashSaleSection`) trong `<Suspense fallback={<...Skeleton />}>`.
2. **Diệt 440 lỗi `any` theo Feature:**
   - Mở rộng & chuẩn hóa `src/types/` (`product.d.ts`, `order.d.ts`, `auth.d.ts`, `blog.d.ts`, `voucher.d.ts`, `student.d.ts`, `contact.d.ts`) thêm `Category`, `Branch`, `FlashSale`, `Banner`, `CartItemApi`, `Review`.
   - Khóa `eslint.config.mjs` thành `'@typescript-eslint/no-explicit-any': 'error'` sau khi xử lý xong toàn bộ feature.
3. **Tách File Vượt 300 Dòng (Mỗi file mục tiêu `< 250–280` dòng):**
   - `cart/page.tsx` (754) $\rightarrow$ `CartPageClient.tsx`, `CartHeaderBar.tsx`, `CartSummarySidebar.tsx`, `CartEmptyState.tsx`, `RemoveCartItemDialog.tsx`.
   - `CartItem.tsx` (515) $\rightarrow$ `CartItemRow.tsx`, `CartVariantSelectorPopover.tsx`.
   - `useCheckoutState.ts` (669) + `useCheckout.ts` (468) $\rightarrow$ `useCheckoutAddress.ts`, `useCheckoutVoucher.ts`, `useCheckoutShipping.ts`, `useCheckoutSubmit.ts`, `checkout/page.tsx` (359) tách `CheckoutPageClient.tsx`.
   - `ProductInfo.tsx` (417) $\rightarrow$ `ProductPriceBox.tsx`, `ProductVariantPicker.tsx`, `ProductActionButtons.tsx`.
   - `ProductReviews.tsx` (353) $\rightarrow$ `ReviewSummaryCard.tsx`, `ReviewItemCard.tsx`.
   - `trade-in/page.tsx` (550) $\rightarrow$ Server `page.tsx` + `TradeInCalculatorClient.tsx` + `TradeInStepsSection.tsx` + `TradeInFaqSection.tsx`.
   - `api/chatbot/route.ts` (391) $\rightarrow$ `src/features/chatbot/server/chatbot-cache.ts`, `chatbot-parser.ts`, `chatbot-faq.ts`, `chatbot-matcher.ts`, giữ `route.ts` mỏng `< 60` dòng.

## 3. Implementation Tasks (Checklist)

- [x] T1: `fe_didongviet_nextjs/src/types/*.d.ts` & `src/features/home|categories|products/services/*.ts` - Bổ sung strict types cho `Banner`, `Category`, `Branch`, `FlashSale`, `Review`, `CartItem`, `ApiResponse<T>`; tạo Server fetchers với `next: { revalidate: 300, tags }` cho Home, Category, Product, Blog, Voucher - Tiêu chí: `pnpm typecheck` pass - Depends on: none
- [x] T2: `src/app/(shop)/page.tsx`, `(category)/trade-in/page.tsx`, `src/features/home/**` - Chuyển Trang chủ & Trade-in sang RSC + `generateMetadata` + `<Suspense>`; tách `ProductSection.tsx` (330 dòng) và `trade-in/page.tsx` (550 dòng) thành các component `< 250` dòng; bỏ toàn bộ `any` - Tiêu chí: view-source `/` và `/trade-in` có HTML sản phẩm & `<title>`/`meta` SSR - Depends on: T1
- [x] T3: `src/app/(shop)/(category)/[categorySlug]/page.tsx`, `[productSlug]/page.tsx`, `src/features/categories/**`, `src/features/products/**` - Chuyển Category & Product Detail sang RSC + `generateMetadata` động theo slug/name/description + `<Suspense>`; tách `ProductInfo.tsx` (417) & `ProductReviews.tsx` (353) xuống `< 250` dòng; bỏ hết `any` - Tiêu chí: mỗi file `< 280` dòng, `pnpm typecheck` pass - Depends on: T1
- [x] T4: `src/app/(shop)/blogs/**`, `vouchers/page.tsx`, `contact/page.tsx`, `search/page.tsx`, `track/page.tsx` - Chuyển `blogs`, `blogs/[slug]`, `vouchers` sang RSC + `generateMetadata` (dùng `blog.metaTitle`, `blog.metaDescription` từ DB); tách `contact/page.tsx` (327) sang `ContactFormClient.tsx` + `react-hook-form`/Zod; bỏ hết `any` - Tiêu chí: mỗi file `< 260` dòng - Depends on: T1
- [x] T5: `src/app/(shop)/cart/page.tsx`, `src/features/cart/**` - Tách `cart/page.tsx` (754) & `CartItem.tsx` (515) xuống `< 260` dòng/file; thay `window.confirm` (`cart/page:202`) & `alert` (`CartItem:44`) bằng `AlertDialog`/Toast; bỏ hết `any` trong `useCartStore.ts` & `cart-actions.ts` - Tiêu chí: mỗi file `< 280` dòng, 0 `any`, 0 `alert/confirm` - Depends on: T1
- [x] T6: `src/app/(shop)/checkout/page.tsx`, `checkout/success/page.tsx`, `src/features/checkout/**` - Tách `useCheckoutState.ts` (669), `useCheckout.ts` (468), `checkout/page.tsx` (359), `AddressModal.tsx` (335) thành hooks/components `< 260` dòng; đọc `GET /api/v1/settings/public` để tự chọn `defaultBranchId` & ẩn `BranchSelector` khi `multiBranchEnabled = false`; bỏ hết `any` & kiểm tra `checkout/success/page.tsx:70` (bỏ `parseFloat` hoặc thay `Number()` an toàn cho VNĐ nguyên) - Tiêu chí: mỗi file `< 280` dòng, 0 `any` - Depends on: T5
- [x] T7: `src/app/(shop)/profile/**`, `src/features/profile/**`, `src/features/orders/**` - Tách `StudentProfileTab.tsx` (359) & `useInfo.ts` (320) xuống `< 260` dòng; thay toàn bộ `alert/confirm` ở `profile/layout.tsx:64,70,88,92` & `useInfo.ts:136` bằng Toast/`AlertDialog`; bỏ hết `any` - Tiêu chí: 0 `alert/confirm`, mỗi file `< 280` dòng - Depends on: T1
- [x] T8: `src/app/api/chatbot/route.ts`, `src/components/chatbot/**`, `src/app/api/**`, `eslint.config.mjs` - Tách `api/chatbot/route.ts` (391 dòng, 22 chỗ `any`) sang `src/features/chatbot/server/*`; loại bỏ toàn bộ `any` còn sót ở `api/**`, `components/layout/**`; khóa `eslint.config.mjs` `@typescript-eslint/no-explicit-any: 'error'` - Tiêu chí: 0 lỗi `any` toàn repo `fe_didongviet_nextjs` - Depends on: T2, T3, T4, T6, T7
- [x] T9: Verify tổng thể & Independent Review Gate - Chạy `pnpm lint && pnpm typecheck && pnpm test && pnpm build` tại `fe_didongviet_nextjs/`; kiểm tra 0 file > 300 dòng, 0 `any`, 0 `window.alert/confirm`, 0 link `/category/`; chạy Reviewer Gate (`hydrogen-high`); đồng bộ toàn bộ `.agents/docs/*` & `README.md` - Depends on: T8

## 4. Verification & Testing

- Lệnh kiểm chứng trong `fe_didongviet_nextjs/`:
  - `pnpm lint` (với `no-explicit-any: 'error'`)
  - `pnpm typecheck`
  - `pnpm test`
  - `pnpm build`
- Kiểm tra file size bằng script thống kê: toàn bộ `fe_didongviet_nextjs/src/**` (trừ `components/ui/sidebar.tsx` sinh bởi shadcn hoặc nếu cần tách helper riêng) đều `< 300` dòng.
- Kiểm tra SEO SSR: `curl` hoặc Inspect HTML trả về từ `/`, `/dien-thoai`, `/dien-thoai/<slug>`, `/blogs/<slug>` phải có `<title>`, `<meta name="description">` và nội dung chính render sẵn từ Server Component.

## 5. Risks & Rollback

- **Rủi ro:** Chuyển `(shop)` sang RSC đòi hỏi backend (`be_didongviet_nestjs`) phải chạy khi chạy `next build` nếu page dùng static generation thay vì dynamic/ISR fallback. *Giảm thiểu:* Các fetcher Server Component có `try/catch` graceful fallback trả `null`/`[]` hoặc cấu hình `export const dynamic = 'force-dynamic'` / `revalidate: 300` để `next build` không sập khi BE chưa bật.
- **Rollback:** Thực hiện theo từng route group (`T2` Home, `T3` Catalog, `T4` CMS, `T5-T6` Cart/Checkout, `T7` Profile), commit nhỏ sau mỗi nhóm pass build.

## Changelog

- 2026-12-06: Khởi tạo `plan8.md` chi tiết cho `Gemini 4 Hydrogen (Medium)`; cập nhật `pnpm`.
- 2026-12-06: Bổ sung xử lý `multiBranchEnabled = false` ở `Checkout` (tự chọn `defaultBranchId` và ẩn `BranchSelector`).

## Execution Log

- **2026-12-07:** Hoàn tất T1..T9.
  - T7 (`profile/**`, `orders/**`) thực thi song song qua subagent tách biệt file sở hữu.
  - Independent Review Gate (`Gemini 4 Hydrogen - High`) phát hiện 3 blockers (`R1`: contract `products`/`blogs`/`totalProducts` từ NestJS ở `home.service.ts` & `category.service.ts`; `R2`: `cartItems` reference gây loop GHN ở `useCheckoutState.ts` & `useCheckoutShipping.ts`; `R3`: thiếu `<Suspense>` ở `trade-in/page.tsx`) -> đã xử lý triệt để và re-verify **APPROVED**.
  - Kiểm chứng sau sửa cuối: `pnpm lint` (0 errors), `pnpm typecheck` (0 errors), `pnpm test` (10/10 pass), `pnpm build` (exit 0), 0 `any`, 0 `alert/confirm`, toàn bộ file nghiệp vụ `< 300` dòng.
  - Deviation: `contact/page.tsx` giữ validation native/typed trong `ContactFormClient.tsx` (không cài thêm `react-hook-form`/`zod` ngoài plan vì `package.json` chưa có sẵn).
