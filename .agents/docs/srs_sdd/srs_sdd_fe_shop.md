# ĐẶC TẢ PHÂN HỆ STOREFRONT (`fe-nextjs-omnishop`)

> Cập nhật: 2026-12-08 (sau Plan 10) | Stack: Next.js 16.5 (App Router), React 19.3, TypeScript 5, Tailwind v4.3, shadcn/ui (`radix-nova`), Zustand 5.1

## 1. Cấu trúc Hiện tại
- **Routes:** `src/app/(auth)/*` (7 trang auth, Server Components có `metadata`), `src/app/(shop)/*` (các trang public `/`, `/trade-in`, `/[categorySlug]`, `/[categorySlug]/[productSlug]`, `/blogs`, `/blogs/[slug]`, `/vouchers`, `/contact` là RSC + `metadata`/`generateMetadata` + `<Suspense>`, đẩy tương tác xuống `*Client.tsx`), `src/app/api/*` (25 Route Handlers BFF).
- **Features Storefront:** `auth`, `blogs`, `cart` (Zustand `useCartStore`), `categories`, `chatbot` (`server/` tách từ `api/chatbot/route.ts`), `checkout`, `contact`, `home`, `orders`, `products` (kèm `utils/variant-attributes.ts`), `profile`, `settings` (`settings.service.ts`), `vouchers`, cùng `components/chatbot/*` và `components/layout/*`.

## 2. Đã Hoàn Thành (Plan 7 & Plan 8)
1. **Plan 7 (Hạ tầng, Proxy Auth Guard & Revalidate):**
   - Gỡ toàn bộ phân hệ Admin khỏi `fe-nextjs-omnishop`, chuyển lockfile sang `pnpm-lock.yaml`, nâng minor các gói cốt lõi (`next@^16.5`, `react@^19.3`, `tailwindcss@^4.3`, `zustand@^5.1`).
   - Triển khai `src/proxy.ts` (`lib/auth-guard.ts`) bảo vệ `/profile/*` & `/checkout/*`, `api/auth/logout` thu hồi refresh token, `POST /api/revalidate` kiểm tra `x-revalidate-secret` bằng `timingSafeEqual` và validate `paths`.
2. **Plan 8 (RSC, SEO Metadata, Diệt `any`, Tách File > 300 Dòng):**
   - **Strict Types & Services:** Chuẩn hóa `src/types/*.d.ts`, dựng `src/lib/server-fetch.ts` và các RSC services (`home.service.ts`, `category.service.ts`, `product.service.ts`, `blog.service.ts`, `voucher.service.ts`) với `next: { revalidate, tags }`.
   - **RSC & SEO:** Chuyển toàn bộ trang public `(shop)` sang Server Components + `generateMetadata`/`metadata` + `<Suspense>`.
   - **Clean Code & Size Guard:** Toàn bộ file nghiệp vụ `< 300` dòng (ngoại trừ `components/ui/sidebar.tsx` sinh bởi shadcn), **0 `any`** (đã khóa `@typescript-eslint/no-explicit-any: 'error'` trong `eslint.config.mjs`), **0 `window.alert/confirm`** (thay bằng `toast` + `Dialog`), **0 `parseFloat`** tại `checkout/success/page.tsx:70`.
   - **Checkout Multi-branch:** `useCheckoutState` đọc `GET /api/v1/settings/public` để tự chọn `defaultBranchId` và ẩn `BranchSelector` khi `multiBranchEnabled = false`.
3. **Plan 10 (White-Label Đa Ngành Hàng — Hướng A):**
   - **Branding & Theme Injection:** `settings.service.ts` (`getPublicSettings`, `sanitizeCssColor`, bọc `resolveImageUrl` cho `logoUrl`/`faviconUrl`) đọc cấu hình từ BE (`tags: ['settings']`), inject `--primary`, `generateMetadata`, logo, hotline, email vào `RootLayout`, `Header`, `Footer` và `/contact`.
   - **Dynamic Home, Category & Feature Flags:** Trang chủ render theo `HomeSection[]` (`GET /api/v1/home-sections` + `section-products.ts` hỗ trợ danh mục con qua `getCategoryProducts`); `CategoriesSection`/`CategoriesMegaMenu` đọc cây `Category` động; `BrandFilters` gọi `GET /api/v1/products/brands`; `/trade-in` (`notFound()`) và tab/khối HSSV ẩn theo feature flags.
   - **Dynamic Variants, Specs & Generic Chatbot:** `variant-attributes.ts` hỗ trợ `attributes` động (`{ Màu, Size }`) và `specs[]` trên `ProductVariantPicker`, `ProductSpecs`, `Cart`, `Checkout`, `Order`; `chatbot-matcher.ts` / `chatbot-parser.ts` khớp `Category.children[]`, `brand`, giá (`k`/`triệu`) và `specs` động từ catalog thực tế.
