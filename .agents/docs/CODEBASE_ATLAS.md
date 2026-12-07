# BẢN ĐỒ MÃ NGUỒN HỆ THỐNG (CODEBASE ATLAS)

> **Mục đích:** Chỉ mục tra cứu Route / Endpoint $\leftrightarrow$ Controller / Page $\leftrightarrow$ Service / Hook $\leftrightarrow$ Schema cho toàn bộ các app.

---

## 1. Backend API Endpoints (`be_didongviet_expressjs` $\rightarrow$ Đích `be-nestjs-omnishop`)

> **Bảo mật & Phân quyền Chi nhánh:** Sử dụng `BranchScopeGuard` kết hợp decorator `@ScopedBranchId` và `AccountRole.BRANCH_MANAGER` để quản lý phạm vi chi nhánh.

| Nghiệp Vụ | Prefix (`/api/v1/...`) | Route File | Controllers | Services | Models |
| :--- | :--- | :--- | :--- | :--- | :--- |
| Auth | `/api/v1/auth` | `auth-user/Auth/auth.route.js` (Express) / `be-nestjs-omnishop/src/modules/auth-user/auth/` (NestJS) | `auth.controller.ts` | `auth.service.ts` | `Session`, `Account` |
| Account | `/api/v1/accounts` | `auth-user/Account/account.route.js` (Express) / `be-nestjs-omnishop/src/modules/auth-user/account/` (NestJS) | `account.controller.ts`, `account.admin.controller.ts` | `account.service.ts` (getProfile populates `orderHistory`) | `Account`, `Address` |
| StudentProfile | `/api/v1/student-profile` | `auth-user/StudentProfile/studentProfile.route.js` (Express) / `be-nestjs-omnishop/src/modules/auth-user/student-profile/` (NestJS) | `student-profile.controller.ts` | `student-profile.service.ts` | `StudentProfile` |
| Category | `/api/v1/categories` | `catalog/Category/category.route.js` (Express) / `be-nestjs-omnishop/src/modules/catalog/category/` (NestJS) | `category.controller.ts`, `category.admin.controller.ts` | `category.service.ts` | `Category` |
| Product | `/api/v1/products` | `catalog/Product/product.route.js` (Express) / `be-nestjs-omnishop/src/modules/catalog/product/` (NestJS) | `product.controller.ts`, `product.admin.controller.ts` | `product-public.service.ts`, `product-admin.service.ts`, `product-image.service.ts` | `Product`, `Inventory` |
| FlashSale | `/api/v1/flash-sales` | `catalog/FlashSale/flashSale.route.js` (Express) / `be-nestjs-omnishop/src/modules/catalog/flash-sale/` (NestJS) | `flash-sale.controller.ts`, `flash-sale.admin.controller.ts` | `flash-sale.service.ts` | `FlashSale` |
| Branch | `/api/v1/branches` | `fulfillment/Branch/branch.route.js` (Express) / `be-nestjs-omnishop/src/modules/fulfillment/branch/` (NestJS) | `branch.controller.ts` | `branch.service.ts` | `Branch` |
| GHN | `/api/v1/ghn` | `fulfillment/GHN/ghn.route.js` (Express) / `be-nestjs-omnishop/src/modules/fulfillment/ghn/` (NestJS) | `ghn.controller.ts` | `ghn.service.ts` | — |
| Inventory | `/api/v1/inventory` | `fulfillment/Inventory/inventory.route.js` (Express) / `be-nestjs-omnishop/src/modules/fulfillment/inventory/` (NestJS) | `inventory.controller.ts` | `inventory-query.service.ts`, `inventory-receipt.service.ts` | `Inventory`, `StockReceipt` |
| Cart | `/api/v1/cart` | `sales/Cart/cart.route.js` (Express) / `be-nestjs-omnishop/src/modules/sales/cart/` (NestJS) | `cart.controller.ts`, `cart.admin.controller.ts` | `cart.service.ts` | `Cart` |
| Order | `/api/v1/orders` | `sales/Order/order.route.js` (Express) / `be-nestjs-omnishop/src/modules/sales/order/` (NestJS) | `order.controller.ts` | `order-pricing.service.ts`, `order-lifecycle.service.ts`, `order-query.service.ts`, `order-return.service.ts` | `Order` |
| Payment | `/api/v1/payment` | `sales/Payment/payment.route.js` (Express) / `be-nestjs-omnishop/src/modules/sales/payment/` (NestJS) | `payment.controller.ts` | `payment.service.ts` | `Order` |
| Voucher | `/api/v1/vouchers` | `sales/Voucher/voucher.route.js` (Express) / `be-nestjs-omnishop/src/modules/sales/voucher/` (NestJS) | `voucher.controller.ts`, `voucher.admin.controller.ts` | `voucher.service.ts`, `voucher-calculator.service.ts` | `Voucher` |
| Analytics | `/api/v1/analytics` | `analytics/Analytics/analytics.route.js` (Express) / `be-nestjs-omnishop/src/modules/analytics/` (NestJS) | `analytics.controller.ts` | `revenue-analytics.service.ts`, `stock-analytics.service.ts` | `Order`, `Product`, `Inventory` |
| Banner | `/api/v1/banners` | `cms/Banner/banner.route.js` (Express) / `be-nestjs-omnishop/src/modules/cms/banner/` (NestJS) | `banner.controller.ts` | `banner.service.ts` | `Banner` |
| Blog | `/api/v1/blogs` | `cms/Blog/blog.route.js` (Express) / `be-nestjs-omnishop/src/modules/cms/blog/` (NestJS) | `blog.controller.ts`, `blog.admin.controller.ts` | `blog.service.ts` | `Blog` |
| Contact | `/api/v1/contacts` | `cms/Contact/contact.route.js` (Express) / `be-nestjs-omnishop/src/modules/cms/contact/` (NestJS) | `contact.controller.ts` | `contact.service.ts` | `Contact` |
| Review | `/api/v1/reviews` | `cms/Review/review.route.js` (Express) / `be-nestjs-omnishop/src/modules/cms/review/` (NestJS) | `review.controller.ts` | `review.service.ts` | `Review` |
| HomeSection | `/api/v1/home-sections` | `be-nestjs-omnishop/src/modules/cms/home-section/` (NestJS) | `home-section.controller.ts` | `home-section.service.ts` | `HomeSection` |
| Settings | `/api/v1/settings` | `be-nestjs-omnishop/src/modules/settings/` (NestJS) | `settings.controller.ts` | `settings.service.ts` | `StoreSetting` |

## 2. Frontend Storefront & Auth (`fe-nextjs-omnishop/src/`)

| Route | Page / Layout | Features / Sub-components | Hooks / Actions / Services / BFF | Quyền |
| :--- | :--- | :--- | :--- | :--- |
| `/login`, `/signup`, `/verify-otp`, `/resend-otp`, `/forgot-password`, `/reset-password`, `/google-login` | `app/(auth)/*/page.tsx` | `features/auth/components/*-form.tsx`, `google-login-callback.tsx` | `features/auth/components/*/actions.ts` | Public |
| `/` | `app/(shop)/page.tsx` (RSC + `<Suspense>`) | `features/home/components/*` (`CategoriesSection`, `CategoriesMegaMenu`, `FlashSaleSection`, `ProductSection`, `ProductCard`, `TradeInSection`, `PromoBanners`, `CustomerGallery`, `BlogSection`) | `home.service.ts` (`getHomeSections`, `serverFetchJson`), `settings.service.ts` (`getPublicSettings`), `shop-actions.ts` (banners) | Public |
| `/[categorySlug]` | `app/(shop)/(category)/[categorySlug]/page.tsx` (RSC + `generateMetadata`) | `CategoryClient.tsx`, `features/categories/components/*` (`BrandFilters`, `SortBar`, `ProductGrid`, `SeoContent`, `FaqSection`) | `category.service.ts`, `useCategory.ts`, `category-actions.ts` | Public |
| `/[categorySlug]/[productSlug]` | `app/(shop)/(category)/[categorySlug]/[productSlug]/page.tsx` (RSC + `generateMetadata`) | `ProductDetailClient.tsx`, `features/products/components/*` (`ProductBreadcrumb`, `ProductGallery`, `ProductInfo`, `ProductVariantPicker`, `ProductActionButtons`, `StoreStock`, `ProductDescription`, `ProductSpecs`, `ProductFAQ`, `ProductNews`, `ProductReviews`, `ReviewItemCard`, `RelatedProducts`) | `product.service.ts`, `useProductDetail.ts`, `product-detail-actions.ts` | Public |
| `/trade-in` | `app/(shop)/(category)/trade-in/page.tsx` (RSC + `<Suspense>`) | `features/home/components/trade-in/*` (`TradeInClient`, `TradeInFormSection`, `TradeInProductGrid`) | `home.service.ts` (`getHomeTradeInProducts`, `getHomeProducts`) | Public |
| `/blogs`, `/blogs/[slug]`, `/vouchers`, `/contact`, `/search`, `/track` | `app/(shop)/*/page.tsx` (`blogs`, `vouchers`, `contact` RSC + `generateMetadata`) | `VouchersClient.tsx`, `ContactFormClient.tsx`, trang tìm kiếm & tra cứu đơn | `blog.service.ts`, `voucher.service.ts`, Direct fetch `NEXT_PUBLIC_API_URL` | Public |
| `/cart`, `/checkout`, `/checkout/success` | `app/(shop)/cart\|checkout/**/page.tsx` | `CartItem`, `CartSummaryBar`, `CartVariantSelectorPopover`, `CartVoucherModal`, `RemoveCartItemDialog`, `CartEmptyState`, `CheckoutPageClient`, `AddressModal`, `NewAddressForm`, `BranchSelector`, `CheckoutAddressForm`, `CheckoutProductList`, `PaymentMethods`, `PaymentSummary` | `useCartStore.ts`, `useCartPage.ts`, `cart-actions.ts`, `useCheckoutState.ts`, `useCheckoutAddress.ts`, `useCheckoutShipping.ts`, `useCheckoutSubmit.ts`, `useCheckoutVoucher.ts`, `checkout-actions.ts`, `/api/cart/*`, `/api/orders`, `/api/payments/*` | Auth (Cart hỗ trợ guest local) |
| `/profile`, `/profile/info`, `/profile/orders`, `/profile/orders/return/[id]`, `/profile/orders/review/[id]`, `/profile/vouchers` | `app/(shop)/profile/**/page.tsx` | `features/profile/components/*` (`ProfileTab`, `AddressesTab`, `PasswordTab`, `StudentProfileTab`, `StudentProfileForm`, `StudentVerifiedView`), `features/orders/components/*` (`OrderCard`, `OrderDetailModal`, `OrderTabs`, `ReturnForm`, `ReviewForm`) | `useInfo.ts`, `useProfileAddresses.ts`, `useProfilePassword.ts`, `useOrders.ts`, `useReturn.ts`, `useReview.ts`, `/api/auth/me`, `/api/student-profile/*`, `/api/reviews/*` | Auth |
| `/api/*` (25 routes) | `app/api/**/route.ts` | BFF proxy tới BE (`auth/*`, `cart/*`, `orders/*`, `payments/*`, `reviews/*`, `student-profile/*`, `branches`, `vouchers`, `chatbot`, `revalidate`) + `features/chatbot/server/*` (`chatbot-cache`, `chatbot-faq`, `chatbot-matcher`, `chatbot-parser`) | `lib/api.ts` (`fetchWithAuth`), `lib/server-fetch.ts`, `lib/revalidate.ts`, `proxy.ts` (`lib/auth-guard.ts` bảo vệ `/profile/*`, `/checkout/*`) | Hỗn hợp |

## 3. Frontend Admin (`fe-react-omnishop-admin/` - React 19 + Vite 8 + Tailwind CSS v4 + shadcn/ui + TanStack Query + React Router 7 + Zod 4)

| Route Admin / Path | Component / Page | Feature Module (`src/features/`) | Hooks / Client Store | Quyền |
| :--- | :--- | :--- | :--- | :--- |
| `/login` | `LoginPage.tsx` | `features/auth/` | `useAdminAuthStore.ts` | Public |
| `/` | `DashboardPage.tsx` | `features/dashboard/` | `useQuery`, `recharts` | `admin`, `branch_manager`, `staff` |
| `/analytics` | `AnalyticsPage.tsx` | `features/analytics/` | `useAnalytics`, `recharts`, `xlsx-js-style`, `html2pdf.js` | `admin`, `branch_manager` |
| `/products` | `ProductsPage.tsx`, `CreateProductModal.tsx`, `EditProductModal.tsx` | `features/products/` | `useProductList`, `useProductForm` | `admin` |
| `/inventory` | `InventoryPage.tsx`, `CreateReceiptModal.tsx` | `features/inventory/` | `useInventory`, `useQuery`, `useMutation` | `admin`, `branch_manager`, `staff` |
| `/orders` | `OrdersPage.tsx`, `OrderDetailsModal.tsx` | `features/orders/` | `useOrder` (phân trang server-side) | `admin`, `branch_manager`, `staff` |
| `/flashsales` | `FlashSalePage.tsx`, `FlashSaleFormModal.tsx` | `features/flashsales/` | `useFlashSale` | `admin` |
| `/banners` | `BannersPage.tsx`, `BannerFormModal.tsx` | `features/banners/` | `useBanner` | `admin` |
| `/branch/:branchId/*` | Layout scoped & Branch switcher | `BranchScopeContext` | `BranchScopeContext.tsx`, `getVnTodayStr()`, `parseVnDateTimeLocal()` | `admin`, `branch_manager`, `staff` |
| `/accounts` | `AccountsPage.tsx` | `features/accounts/` | `useQuery`, `useMutation` | `admin` |
| `/categories` | `CategoriesPage.tsx` | `features/categories/` | `useQuery`, `useMutation` | `admin` |
| `/branches` | `BranchesPage.tsx` | `features/branches/` | `useQuery`, `useMutation` | `admin` |
| `/vouchers` | `VouchersPage.tsx` | `features/vouchers/` | `useQuery`, `useMutation` | `admin` |
| `/blogs` | `BlogsPage.tsx` | `features/blogs/` | `useQuery`, `useMutation` | `admin`, `branch_manager`, `staff` |
| `/contacts` | `ContactsPage.tsx` | `features/contacts/` | `useQuery`, `useMutation` | `admin`, `branch_manager`, `staff` |
| `/student-verifications` | `StudentVerificationsPage.tsx` | `features/student-verifications/` | `useQuery`, `useMutation` | `admin`, `branch_manager`, `staff` |
| `/home-sections` | `HomeSectionsPage.tsx`, `HomeSectionFormModal.tsx` | `features/home-sections/` | `useHomeSections` | `admin` |
| `/settings` | `SettingsPage.tsx`, `BrandingSettingsTab.tsx`, `OperationsSettingsTab.tsx` | `features/settings/` | `useStoreSettings` | `admin` |
| Core infrastructure | `src/lib/http-client.ts`, `src/lib/vn-date.ts` | Single-flight refresh | `fetch` API wrapper, `getVnTodayStr()`, `parseVnDateTimeLocal()` | — |
| Layout & Routing | `AdminLayout.tsx`, `AdminHeader.tsx`, `AdminSidebar.tsx`, `sidebar-menu.config.ts`, `router.tsx`, `ProtectedAdminRoute.tsx`, `BranchScopeContext.tsx` | `components/layout/`, `app/`, `contexts/` | React Router 7 | `admin`, `branch_manager`, `staff` |
