# Review 8: Tối Ưu Storefront `fe_didongviet_nextjs` (RSC, SEO Metadata, Diệt `any` & Tách File > 300 Dòng)

> Plan: .agents/docs/plans/plan8.md | Reviewed: 2026-12-07 | Base: `05d57ff` (`dev`) | Verdict: Request changes

## 1. Tóm tắt
- Đã chuyển các trang public trọng tâm của `(shop)` (`/`, `/trade-in`, `/[categorySlug]`, `/[categorySlug]/[productSlug]`, `/blogs`, `/blogs/[slug]`, `/vouchers`, `/contact`) sang Server Components (RSC) kèm `metadata`/`generateMetadata` và `<Suspense>`, đồng thời tách toàn bộ 14 file nghiệp vụ vượt 300 dòng xuống dưới ngưỡng (`< 296` dòng; chỉ còn `src/components/ui/sidebar.tsx` của shadcn là 702 dòng).
- Đã loại bỏ 100% explicit `any` và `window.alert`/`window.confirm` trong `fe_didongviet_nextjs/src/`, khóa `@typescript-eslint/no-explicit-any: 'error'` trong `eslint.config.mjs`, bỏ `parseFloat` tại `checkout/success/page.tsx:70`, và toàn bộ `pnpm lint`, `pnpm typecheck`, `pnpm test` (10/10), `pnpm build` (42 routes) đều pass.
- Tuy nhiên vẫn còn **2 phát hiện mức Major** cần xử lý trước khi Approve: (1) sai contract query param `exclude` vs `currentId` ở `getRelatedBlogs` khiến bài viết hiện tại không được loại trừ khỏi danh sách liên quan, và (2) chưa đồng bộ `.agents/docs/CODEBASE_ATLAS.md` & `README.md` theo tiêu chí T9 của `plan8.md`.

## 2. Đối chiếu với Plan

| Task | Trạng thái | Ghi chú |
| :--- | :--- | :--- |
| T1 (Strict types & RSC `services/`) | Đạt | Đã tạo `src/types/common.d.ts`, chuẩn hóa `product.d.ts`, `order.d.ts`, `auth.d.ts`, `contact.d.ts`, `voucher.d.ts`; dựng `src/lib/server-fetch.ts` cùng `home.service.ts`, `category.service.ts`, `product.service.ts`, `blog.service.ts`, `voucher.service.ts` với `next: { revalidate, tags }`. |
| T2 (Trang chủ & Trade-in RSC + tách file) | Đạt | `app/(shop)/page.tsx` (208 dòng) & `(category)/trade-in/page.tsx` (35 dòng) chuyển sang RSC + `metadata` + `<Suspense>`; tách `ProductCard.tsx` (123) khỏi `ProductSection.tsx` (182) và `TradeInClient.tsx` (134) / `TradeInFormSection.tsx` (274) / `TradeInProductGrid.tsx` (102). Còn sót hook `useShop.ts` chưa dọn (R3). |
| T3 (Category & Product Detail RSC + tách file) | Đạt | `[categorySlug]/page.tsx` (79 dòng) & `[productSlug]/page.tsx` (86 dòng) dùng RSC + `generateMetadata` + `<Suspense>`; tách `ProductInfo.tsx` (166), `ProductReviews.tsx` (203), `ProductVariantPicker.tsx` (133), `ProductActionButtons.tsx` (91), `ReviewItemCard.tsx` (139). Có lặp fetch client nhẹ (R4). |
| T4 (`blogs`, `vouchers`, `contact`, `search`, `track`) | Thiếu (R1) | `blogs/page.tsx` (135), `blogs/[slug]/page.tsx` (172), `vouchers/page.tsx` (61), `contact/page.tsx` (99) đã sang RSC + `metadata`/`generateMetadata`; `ContactFormClient.tsx` (183), `search/page.tsx` (258), `track/page.tsx` (216) đều `< 260` dòng. Tuy nhiên `blog.service.ts:26` gửi query `exclude` thay vì `currentId` (R1). |
| T5 (Cart tách file, bỏ `alert/confirm` & `any`) | Đạt | Tách `cart/page.tsx` (176), `CartItem.tsx` (245), `useCartPage.ts` (271), `CartSummaryBar.tsx` (125), `CartVariantSelectorPopover.tsx` (101), `RemoveCartItemDialog.tsx` (61), `CartEmptyState.tsx` (23), `CartVoucherModal.tsx` (60). `useCartStore.ts` còn 287 dòng (`< 300`). 0 `alert/confirm`, 0 `any`. |
| T6 (Checkout tách file, `settings/public`, bỏ `parseFloat`) | Đạt | Tách `checkout/page.tsx` (19), `CheckoutPageClient.tsx` (284), `useCheckoutState.ts` (179), `useCheckoutAddress.ts` (43), `useCheckoutShipping.ts` (179), `useCheckoutSubmit.ts` (141), `useCheckoutVoucher.ts` (94), `AddressModal.tsx` (203), `NewAddressForm.tsx` (124); xóa `useCheckout.ts`; bỏ `parseFloat` ở `checkout/success/page.tsx:70`; hỗ trợ `multiBranchEnabled` + `defaultBranchId`. |
| T7 (Profile & Orders tách file, bỏ `alert/confirm`) | Đạt | Tách `StudentProfileTab.tsx` (129) -> `StudentProfileForm.tsx` (212) + `StudentVerifiedView.tsx` (65); `useInfo.ts` (135) -> `useProfileAddresses.ts` (172) + `useProfilePassword.ts` (66); `profile/layout.tsx` (295 dòng, `< 300`) dùng `toast.error` thay `alert`. 0 `alert/confirm`, 0 `any`. |
| T8 (Chatbot tách `server/`, khóa `no-explicit-any`) | Đạt | `api/chatbot/route.ts` còn 37 dòng, tách logic sang `src/features/chatbot/server/` (`chatbot-cache.ts`, `chatbot-faq.ts`, `chatbot-matcher.ts`, `chatbot-parser.ts`); `eslint.config.mjs:12` khóa `@typescript-eslint/no-explicit-any: 'error'`. |
| T9 (Verify tổng thể & đồng bộ docs) | Thiếu (R2) | Toàn bộ lệnh verify pass (`lint`, `typecheck`, `test`, `build`); `CHANGELOG.md`, `SRS_SDD.md`, `srs_sdd_fe_shop.md` đã cập nhật, nhưng **chưa cập nhật `CODEBASE_ATLAS.md` và `README.md`** (R2). |

- **File ngoài phạm vi / Deviations:**
  - Không chạm `be_didongviet_nestjs/` và `fe_didongviet_admin/` (đúng Out of scope).
  - Deviation đã ghi nhận hợp lệ trong `plan8.md:76`: `ContactFormClient.tsx` giữ validation native/typed thay vì cài thêm `react-hook-form`/`zod` ngoài plan.
  - Một số file hơi vượt mục tiêu mềm `260–280` dòng nhưng vẫn đạt chuẩn cứng `< 300` dòng của `project.json`: `profile/layout.tsx` (295), `useCartStore.ts` (287), `verify-otp-form.tsx` (285), `CheckoutPageClient.tsx` (284), `CategoriesSection.tsx` (283).

## 3. Phát hiện

| ID | Mức độ | Vị trí (path:line) | Vấn đề | Hướng xử lý |
| :--- | :--- | :--- | :--- | :--- |
| R1 | Major | [blog.service.ts](file:///d:/PROJECT/Website_Didongviet/fe_didongviet_nextjs/src/features/blogs/services/blog.service.ts#L24-L29) | `getRelatedBlogs(category, excludeId)` gắn query param `exclude` (`/blogs/related?category=...&exclude=...`), trong khi cả BE NestJS ([blog.dto.ts](file:///d:/PROJECT/Website_Didongviet/be_didongviet_nestjs/src/modules/cms/blog/dto/blog.dto.ts#L169-L177), [blog.service.ts](file:///d:/PROJECT/Website_Didongviet/be_didongviet_nestjs/src/modules/cms/blog/blog.service.ts#L92-L94)) lẫn BE ExpressJS ([blog.controller.js](file:///d:/PROJECT/Website_Didongviet/be_didongviet_expressjs/src/modules/cms/Blog/blog.controller.js#L133-L137)) đều đọc `currentId`. Do NestJS bật `ValidationPipe({ whitelist: true })` ([main.ts](file:///d:/PROJECT/Website_Didongviet/be_didongviet_nestjs/src/main.ts#L69-L73)), tham số `exclude` bị tước bỏ nên bài viết đang đọc vẫn có thể xuất hiện trong mục "Bài viết liên quan". | Đổi `query.set('exclude', excludeId)` thành `query.set('currentId', excludeId)` tại `fe_didongviet_nextjs/src/features/blogs/services/blog.service.ts:26`. |
| R2 | Major | [CODEBASE_ATLAS.md](file:///d:/PROJECT/Website_Didongviet/.agents/docs/CODEBASE_ATLAS.md#L37-L44), [README.md](file:///d:/PROJECT/Website_Didongviet/README.md#L29-L58) | Thiếu đồng bộ tài liệu theo T9 của `plan8.md` (`đồng bộ toàn bộ .agents/docs/* & README.md`): (1) `CODEBASE_ATLAS.md:37-44` chưa được sửa trong commit `05d57ff`, vẫn liệt kê `useCheckout.ts` đã xóa (dòng 42) và `useShop.ts, shop-actions.ts` cũ (dòng 37, 40), đồng thời thiếu các RSC `services/`, `*Client.tsx`, `features/chatbot/server/*`, `useCartPage.ts`, `useCheckoutAddress/Shipping/Submit/Voucher.ts`, `useProfileAddresses/Password.ts`, `StudentProfileForm/VerifiedView.tsx`. (2) `README.md` chưa được cập nhật (vẫn chỉ mô tả `be_didongviet_expressjs` và deps Admin cũ trong `fe_didongviet_nextjs`). | Cập nhật bảng `Frontend Storefront & Auth` trong `.agents/docs/CODEBASE_ATLAS.md:37-44` phản ánh đúng cấu trúc sau Plan 8, và cập nhật `README.md` (stack monorepo `be_didongviet_nestjs`, `fe_didongviet_nextjs` sau Plan 7–8, `fe_didongviet_admin`, `pnpm`). |
| R3 | Minor | [useShop.ts](file:///d:/PROJECT/Website_Didongviet/fe_didongviet_nextjs/src/features/home/hooks/useShop.ts#L25) | `useShop.ts` không còn file nào import sau khi `app/(shop)/page.tsx` chuyển sang RSC dùng `home.service.ts` (dead code). | Gỡ file `useShop.ts` (và các hàm thừa trong `shop-actions.ts` nếu không còn `CategoriesSection`/`PromoBanners` dùng). |
| R4 | Minor | [ProductDetailClient.tsx](file:///d:/PROJECT/Website_Didongviet/fe_didongviet_nextjs/src/features/products/components/ProductDetailClient.tsx#L158-L159), [useCategory.ts](file:///d:/PROJECT/Website_Didongviet/fe_didongviet_nextjs/src/features/categories/hooks/useCategory.ts#L30) | (1) `[productSlug]/page.tsx:57-66` fetch sẵn `relatedProducts` trên server và truyền qua `initialData`, nhưng `ProductDetailClient.tsx:158-159` render `<RelatedProducts productId={product._id} ... />` tự fetch lại từ client mà không nhận `initialData.relatedProducts`. (2) `useCategory.ts:30` đặt `hasInitialProducts = useRef((initialData?.products?.length ?? 0) > 0)` nên khi một danh mục có `0` sản phẩm thật, client vẫn fetch lại dư thừa ngay sau SSR. | Truyền `initialProducts` vào `<RelatedProducts>` (hoặc bỏ fetch thừa ở server nếu tách theo `isUsed` dưới `<Suspense>`); ở `useCategory.ts:30` đổi điều kiện thành `useRef(Boolean(initialData?.products))`. |

## 4. Kết quả Verification

| Lệnh | Kết quả | Khớp với báo cáo Executor? |
| :--- | :--- | :--- |
| `pnpm lint` (`fe_didongviet_nextjs`) | **Pass** (`exit 0`, **0 errors**, 68 warnings pre-existing `no-img-element` / `no-unused-vars` / `no-location-assign-relative-destination`) | Khớp (`0 errors`). |
| `pnpm typecheck` (`fe_didongviet_nextjs`) | **Pass** (`tsc --noEmit`, 0 errors, `exit 0`) | Khớp (`0 errors`). |
| `pnpm test` (`fe_didongviet_nextjs`) | **Pass** (`node --test`, 10/10 tests pass, 2 suites, 0 skipped, `exit 0`) | Khớp (`10/10 pass`). |
| `pnpm build` (`fe_didongviet_nextjs`) | **Pass** (`next build`, 42/42 routes static/ISR/dynamic, `exit 0`) | Khớp (`exit 0`). |
| Kiểm tra tĩnh (`src/**/*.{ts,tsx}`) | **0** explicit `any`, **0** `window.alert/confirm`, **0** `parseFloat` trong `orders/vouchers/products/checkout/cart`, **0** link UI `/category/`, **0** file nghiệp vụ `> 300` dòng (chỉ `components/ui/sidebar.tsx` 702 dòng của shadcn). | Khớp. |

## 5. Kiểm tra Tài liệu
- `CHANGELOG.md`: Đã cập nhật mục Plan 8 đầy đủ (`CHANGELOG.md:7-12`).
- `SRS_SDD.md`: Đã cập nhật Document History (`SRS_SDD.md:103`), tuy nhiên sơ đồ Topology tại `SRS_SDD.md:15-26` vẫn mang nhãn trạng thái trước Plan 5–8 (`Hiện tại (/admin) -> NextShop`, `Đích (Plan 5-6)`).
- `srs_sdd/srs_sdd_fe_shop.md`: Đã cập nhật đầy đủ cấu trúc và kết quả Plan 7 & Plan 8.
- `CODEBASE_ATLAS.md`: **Chưa đồng bộ** phần `fe_didongviet_nextjs` tại `CODEBASE_ATLAS.md:37-44` (R2).
- `README.md`: **Chưa đồng bộ** theo yêu cầu T9 của `plan8.md` (R2).

## 6. Open Questions
- Endpoint `GET /api/v1/settings/public` mà `fe_didongviet_nextjs/src/features/checkout/actions/checkout-actions.ts:37` và `home.service.ts:71` gọi hiện chưa có controller tương ứng trong `be_didongviet_nestjs` (mới có đọc collection `storesettings` trực tiếp trong `be_didongviet_nestjs/src/modules/sales/order/repositories/order.repository.ts:26`). Hiện FE xử lý fallback an toàn (`null` -> `multiBranchEnabled = true`), cần xác nhận khi nào bổ sung `SettingsController` phía BE để kích hoạt chế độ single-branch (`multiBranchEnabled = false`) end-to-end.

## 7. Verdict & Bước tiếp theo
- **Verdict:** **Request changes** (còn 2 Major: R1, R2).
- **Bước tiếp theo:** Chạy `/fix` (hoặc `/act` bổ sung trên Plan 8) để:
  1. Đổi query param `exclude` thành `currentId` trong `fe_didongviet_nextjs/src/features/blogs/services/blog.service.ts:26` (R1).
  2. Đồng bộ `.agents/docs/CODEBASE_ATLAS.md:37-44` và `README.md` (kèm cập nhật nhãn Topology `SRS_SDD.md:15-26` nếu cần) (R2), cân nhắc dọn dead hook `useShop.ts` (R3).
