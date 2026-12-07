# ĐẶC TẢ PHÂN HỆ BACKEND (`be_didongviet_expressjs` $\rightarrow$ `be-nestjs-omnishop`)

> Baseline: 2026-12-06 | Legacy tham chiếu: Express 5 ESM (`be_didongviet_expressjs`) | Hiện tại: NestJS TypeScript (`be-nestjs-omnishop`, hoàn tất Plan 2–4 & Plan 9: Auth, Catalog, CMS, Fulfillment, Sales, Analytics, BranchScopeGuard, Settings, HomeSection)

## 1. Cấu trúc & Cơ chế Hiện tại
- Entry points: `server.js:1-16`, `src/app.js:1-51`, `src/config/db.js:1-13`, `src/routes/index.js:1-56`.
- Import aliases trong `be_didongviet_expressjs/package.json:23-46`: `#utils/*`, `#middlewares/*`, `#config/*`, và 18 `#<module>/*`.
- Middlewares: `auth.middleware.js` (`protect`, `adminRole`, `staffRole`, `validateUserFields`, `optionalAuth`), `error.middleware.js` (`notFound`, `errorHandler`), `upload.middleware.js` (Multer diskStorage tới `uploads/`), `validate.middleware.js` (Joi — **chưa được sử dụng**).

## 2. Lỗi & Điểm Cần Tối Ưu Khi Chuyển Sang NestJS
1. **Auth & Bảo mật (Plan 2):**
   - `auth.service.js:56-75`: `googleLoginService` nhận raw `{ email, name, googleId }` không verify ID Token với Google.
   - `Session.model.js:7`: `ref: 'User'` sai với model `'Account'`, làm crash `refreshAccessTokenService` (`auth.service.js:128`).
   - `login.auth.controller.js:7-12,66,80`: cookie `secure: true, sameSite: 'none'` cố định, `refresh` chỉ đọc cookie (lệch với Next.js BFF gửi body), `logout` chưa mount vào `auth.route.js`.
   - `emailService.js:14,29`: gửi OTP mọi user cho `GMAIL_ADMIN`; text "5 phút" lệch với `auth.service.js:99` (10 phút).
   - `auth.middleware.js:19-30`: `protect` không chặn user `null`/`isDeleted`; route `voucher`/`contact`/`branch` gọi trùng `protect, adminRole`.
2. **Catalog, CMS & Fulfillment (Plan 3):**
   - `inventory.route.js:8-32`: route `GET` công khai, route ghi chỉ check `protect` (thiếu `adminRole`/`staffRole`).
   - `inventory.admin.service.js:112-119`: `getLowStockProductsService` load toàn bộ `Product` vào RAM; `inventory.service.js:1-7` là stub rỗng.
   - `product.controller.js:12-25,89`: không giới hạn `limit`, dùng `$regex` thô chưa escape. `product.admin.service.js:110-120`: tạo `Inventory` không nằm trong transaction.
   - Thiếu `POST /api/v1/banners/upload` phía BE và cơ chế gọi `/api/revalidate` tới Next.js Storefront.
3. **Sales & Analytics (Plan 4):**
   - `order.service.js:126-149`: nhận `discountDMember`, `tradeInBonus`, `discountVoucher`, `shippingPrice` thẳng từ `req.body`; `FlashSale.soldCount` (`:100-104`) tăng không kiểm tra giới hạn tồn FlashSale; `cancelOrderService` (`:197-238`) thiếu transaction và ownership check.
   - `order.route.js:38,45-48,56`: `DELETE /:id`, `PUT /:id/pay|receive|return` thiếu RBAC/ownership; `GET /search` public lộ PII. `getAllOrders` (`order.controller.js:249`) thiếu phân trang.
   - `payment.controller.js:221-289`: `handleVNPayReturn` & `handleMoMoReturn` tự cập nhật `isPaid=true` không verify HMAC; `handleMoMoIPN` (`:64-108`) thiếu verify `amount` và idempotency; `catch (dbError) {}` rỗng.
   - `analytics.service.js` (851 dòng): dùng `setHours(0,0,0,0)` và `new Date(\`${str}T00:00:00\`)` không `+07:00`; tương tự `flashSale.controller.js:6,56`, `order.service.js:43`, `cart.service.js:29`, `payment.service.js:184`.
4. **Kiến trúc Layered & Validation:**
   - 11/18 module có `*.service.js` là stub 7 dòng, đẩy toàn bộ query vào Controller; 17/18 `*.validation.js` là stub 6 dòng và không route nào dùng `validate()`.
   - Đích `be-nestjs-omnishop`: tách chuẩn `Controller` $\rightarrow$ `Service` $\rightarrow$ `BaseRepository` (`@InjectModel` chỉ nằm ở Repository), Class DTO + global `ValidationPipe`, mỗi file `< 250–300` dòng.
