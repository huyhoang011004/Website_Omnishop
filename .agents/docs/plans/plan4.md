# Plan 4: Chuyển Đổi `Sales` & `Analytics` Sang `be_didongviet_nestjs` + Vá Lỗ Hổng Tài Chính & Concurrency

> Status: Done | Created: 2026-12-06 | Target Model: Gemini 4 Hydrogen (Medium) | Depends on: Plan 3

## 1. Overview & Affected Files

- **Mục tiêu:** Chuyển đổi 5 module trọng yếu cuối cùng (`Cart`, `Voucher`, `Order`, `Payment`, `Analytics`) sang `be_didongviet_nestjs/`, xử lý triệt để mọi lỗ hổng tài chính/IDOR/race-condition/timezone, và đối chiếu toàn bộ 30 kịch bản `TESTCASES.md` trước khi cutover BE.
- **Out of scope:** Không sửa FE (`fe_didongviet_admin` thuộc Plan 5–6, `fe_didongviet_nextjs` thuộc Plan 7–8).
- **Affected Files (Track sở hữu độc quyền `be_didongviet_nestjs/`):**

| Track | Path | Action | Lý do |
| :--- | :--- | :--- | :--- |
| **Voucher** | `be_didongviet_nestjs/src/modules/sales/voucher/**` | add | Migrate `Voucher` (`Voucher.model.js`, `voucher.user/admin.controller.js`, `voucherHelper.js` -> `VoucherCalculatorService` + `VoucherRepository`) |
| **Cart** | `be_didongviet_nestjs/src/modules/sales/cart/**` | add | Migrate `Cart` (`cart.controller.js` 403 dòng + `cart.service.js` -> tách `CartRepository`, `CartService`, `CartController`, `CartAdminController`; dùng `vn-date.helper.ts`) |
| **Order** | `be_didongviet_nestjs/src/modules/sales/order/**` | add | Migrate `Order` (`order.controller.js` 526 dòng + `order.service.js` 239 dòng -> tách `OrderRepository`, `OrderPricingService`, `OrderLifecycleService`, `OrderQueryService`, `OrderController`, `OrderAdminController`) |
| **Payment** | `be_didongviet_nestjs/src/modules/sales/payment/**` | add | Migrate `Payment` (`payment.controller.js` 302 dòng + `payment.service.js` -> tách `MoMoGatewayService`, `VnPayGatewayService`, `PaymentService`, `PaymentController`) |
| **Analytics** | `be_didongviet_nestjs/src/modules/analytics/**` | add | Tách `analytics.service.js` (851 dòng) thành `AnalyticsRepository`, `RevenueAnalyticsService`, `StockAnalyticsService`, `AnalyticsController` + `vn-date.helper.ts` |
| **Testing & Parity** | `be_didongviet_nestjs/test/testcases-parity.e2e-spec.ts` | add | Bộ test đối chiếu 30 kịch bản `TESTCASES.md` (TC01–TC30) |
| **App & Docs** | `be_didongviet_nestjs/src/app.module.ts`, `.agents/docs/*` | edit | Đăng ký `SalesModule`, `AnalyticsModule`; đồng bộ docs sau verify |

## 2. Technical Approach — Các Điểm Vá Trọng Yếu

1. **Order Pricing & Transaction Concurrency (`order.service.js:100-149, 197-238`):**
   - **Cấm nhận giá/chiết khấu từ client:** Khi tạo đơn (`CreateOrderDto`), server chỉ nhận `orderItems[]`, `shippingAddress`, `paymentMethod`, `branchId`, `appliedVoucher`, `useTradeIn` (nếu có). `OrderPricingService` tự tính lại:
     - Giá từng item (ưu tiên FlashSale nếu đang trong khung giờ GMT+7 và atomic `$inc` `soldCount` với điều kiện `soldCount + qty <= flashSaleStock`).
     - `discountDMember` từ `Account.membershipLevel` / `StudentProfile` + `Product.discountDMember`.
     - `discountVoucher` từ `VoucherCalculatorService` (kiểm tra `usageLimit`, `maxUsagePerUser`, `isHSSVOnly`, `minOrderAmount`) + atomic `$inc` `usedCount` với điều kiện `usedCount < usageLimit`.
     - `shippingPrice` tính theo quy tắc chuẩn (hoặc GHN fee server-side).
   - **Transaction cho `cancelOrder`:** Kiểm tra `order.user === currentUser._id` (hoặc `admin`/`staff`), bọc trong Mongoose `session` cập nhật `orderStatus: 'Đã hủy'` (atomic điều kiện `orderStatus: 'Chờ xác nhận'`), hoàn `Inventory` và giảm `Voucher.usedCount` (điều kiện `usedCount > 0`).
2. **Order RBAC, Ownership, Branch Scope & PII (`order.route.js:38-56` & `order.controller.js:27-95,218-303,419-525`):**
   - `DELETE /orders/:id`: khóa `@Roles(AccountRole.ADMIN)`.
   - `PUT /orders/:id/pay`: tách quyền — user thường KHÔNG thể tự set `isPaid = true` bằng PUT trần (chỉ Admin/BranchManager/Staff thu tiền tại chi nhánh tương ứng mới được gọi, hoặc chỉ qua Payment IPN).
   - `PUT /orders/:id/cancel`, `receive`, `return`: bắt buộc check `String(order.user) === String(user._id)` (trừ `admin`/`branch_manager`/`staff` khi cancel đúng chi nhánh).
   - `GET /orders` (`getAllOrders`), `PUT /orders/:id/status`, `PUT /orders/:id/deliver`: gắn `@Roles(ADMIN, BRANCH_MANAGER, STAFF)` + `BranchScopeGuard` (nhân viên/quản lý chỉ thấy và xử lý đơn thuộc `req.user.branch`); bổ sung phân trang `page`, `limit <= 100`, filter theo `status`/`branchId`.
   - `CreateOrderDto.branchId`: nếu `StoreSettings.multiBranchEnabled === false`, tự lấy `defaultBranchId` khi client không gửi; nếu `multiBranchEnabled === true`, bắt buộc `branchId` (khớp `TESTCASES.md` TC29).
   - `GET /orders/search`: yêu cầu `@UseGuards(JwtAuthGuard)` (`admin` xem mọi đơn; `branch_manager`/`staff` xem đơn chi nhánh mình; `user` chỉ tìm đơn của chính mình) hoặc trả dữ liệu đã mask PII.
3. **Payment Security (`payment.controller.js:64-108, 221-289` & `payment.service.js:11-29, 184`):**
   - Bỏ hardcode fallback secret MoMo/VNPay khỏi code (đọc từ `ConfigService`, ném lỗi rõ ràng khi chưa cấu hình).
   - `GET /payment/vnpay/return` & `GET /payment/momo/return`: **TUYỆT ĐỐI KHÔNG** cập nhật `order.isPaid = true` khi không có verify HMAC hợp lệ. `VNPayReturn` phải gọi `verifyVnPayCallback` (read-only hoặc chỉ trả trạng thái xác nhận nếu chữ ký + `amount` khớp 100%; khuyến nghị chuẩn hóa chỉ IPN mới chốt đơn, hoặc Return URL bắt buộc verify HMAC nghiêm ngặt trước khi cập nhật fallback cho localhost).
   - `POST /payment/momo/ipn`: bắt buộc kiểm tra `Number(body.amount) === Math.round(order.totalPrice)` và atomic update `Order.findOneAndUpdate({ _id: orderId, isPaid: false }, { $set: { isPaid: true, ... } })` để đảm bảo idempotency; xóa mọi `catch (dbError) {}` rỗng.
   - `formatVnPayDate`: ép múi giờ `Asia/Ho_Chi_Minh` (`GMT+7`).
4. **Analytics (`analytics.service.js` 851 dòng) & Phân quyền Chi nhánh:**
   - Tách thành 3 class `< 280` dòng: `AnalyticsRepository`, `RevenueAnalyticsService`, `StockAnalyticsService`.
   - Dùng `VnDateHelper` thay cho `setHours(0,0,0,0)` (`analytics.service.js:21`) và `new Date(\`${str}T00:00:00\`)` (`:45-46, 124-125`).
   - Mở `@Roles(AccountRole.ADMIN, AccountRole.BRANCH_MANAGER)` + `BranchScopeGuard` (vẫn trả `403` cho `STAFF` & `USER`, khớp TC23): `admin` xem tổng hoặc lọc `?branchId=...`; `branch_manager` bị ép lọc theo `req.scopedBranchId` (riêng `branch-ranking` chỉ mở cho `ADMIN`).
   - Nối lại populate `orderHistory` trong `AccountService.getProfile` (`account.service.ts:36-45`, lưu ý Open Question #2 trong `review2.md`).

## 3. Implementation Tasks (Checklist)

- [x] T1: `be_didongviet_nestjs/src/modules/sales/voucher/**` - Migrate `VoucherSchema`, `VoucherRepository`, `VoucherService`, `VoucherCalculatorService` (thay `voucherHelper.js` — đảm bảo không mutate mảng `hssvTiers` khi `.sort()`), `VoucherController`, `VoucherAdminController`, DTOs (`CreateVoucherDto` kiểm tra `expiryDate > startDate`, nested `HssvTierDto` đủ `@IsDefined()` + `@ValidateNested()` + `@Type()`) - Tiêu chí: `voucher.service.spec.ts` pass - Depends on: none
- [x] T2: `be_didongviet_nestjs/src/modules/sales/cart/**` - Migrate `CartSchema`, `CartRepository`, `CartService`, `CartController`, `CartAdminController`, DTOs (`AddToCartDto`, `UpdateCartItemDto`, `ChangeVariantDto`, `ApplyVoucherDto`); tách query khỏi controller; dùng `VnDateHelper` khi check FlashSale price - Tiêu chí: `cart.service.spec.ts` pass, file `< 250` dòng - Depends on: T1
- [x] T3: `be_didongviet_nestjs/src/modules/sales/order/**` & `auth-user/account/account.service.ts` - **[Spec-locked Test]** Tạo `OrderSchema` (thêm index `{ user: 1, createdAt: -1 }`, `{ orderStatus: 1, deliveredAt: -1 }`, `{ branch: 1, createdAt: -1 }`), `OrderRepository`, `OrderPricingService`, `OrderLifecycleService`, `OrderQueryService`, `OrderController`, DTOs; nối lại `orderHistory` trong `AccountService.getProfile`; viết `order-security.spec.ts` trước khi implement để chốt: (a) server bỏ qua `discountVoucher`/`shippingPrice` giả từ client, (b) race condition 2 request mua cùng 1 FlashSale/Inventory cuối cùng, (c) atomic `cancelOrder` rollback + guard `usedCount > 0`, (d) RBAC/ownership/BranchScope matrix cho `DELETE`, `pay`, `status`, `deliver`, `receive`, `return`, `search`, (e) phân trang `getAllOrders` & auto-fallback `defaultBranchId` khi `multiBranchEnabled = false` - Tiêu chí: `order-security.spec.ts` & `order.service.spec.ts` pass - Depends on: T2
- [x] T4: `be_didongviet_nestjs/src/modules/sales/payment/**` - **[Spec-locked Test]** Migrate `MoMoGatewayService`, `VnPayGatewayService`, `PaymentService`, `PaymentController`, DTOs; viết `payment-security.spec.ts` kiểm chứng: (a) Return URL không bao giờ tự set `isPaid=true` khi sai/thiếu chữ ký HMAC, (b) MoMo IPN reject khi `amount !== order.totalPrice` và idempotent khi gọi 2 lần, (c) `formatVnPayDate` đúng GMT+7 dưới `TZ=UTC` - Depends on: T3
- [x] T5: `be_didongviet_nestjs/src/modules/analytics/**` - **[Spec-locked Test]** Tách `analytics.service.js` (851 dòng) sang `AnalyticsRepository`, `RevenueAnalyticsService`, `StockAnalyticsService`, `AnalyticsController`, `QueryAnalyticsDto`; mở `@Roles(ADMIN, BRANCH_MANAGER)` + `BranchScopeGuard` (ép `branch_manager` chỉ xem chi nhánh mình, trả `403` cho `STAFF`/`USER`); thay `setHours` & date string parsing bằng `VnDateHelper` (`+07:00`) - Tiêu chí: `analytics.service.spec.ts` pass dưới `TZ=UTC`, mỗi file `< 280` dòng - Depends on: T3
- [x] T6: `be_didongviet_nestjs/src/app.module.ts` & `be_didongviet_nestjs/test/testcases-parity.e2e-spec.ts` - Đăng ký `SalesModule`, `AnalyticsModule`; viết bộ test kiểm chứng đủ 30 kịch bản `TESTCASES.md` (TC01–TC30) - Tiêu chí: 30/30 kịch bản đạt kỳ vọng (trừ các case lỗi bảo mật đã siết chặt thì cập nhật rõ ghi chú trong test) - Depends on: T4, T5
- [x] T7: Verify tổng thể Plan 4 & Independent Review Gate - Chạy `pnpm lint && pnpm typecheck && pnpm test && pnpm build` tại `be_didongviet_nestjs/`; kiểm tra không còn `parseFloat` trong `modules/sales` hay `modules/analytics` (guard.js `forbidParseFloatDirs`), 0 `any`, 0 file > 300 dòng; mở Reviewer Gate (`opus` hoặc `hydrogen-high`) review toàn bộ nhánh Auth/Payment/Order; cập nhật `.agents/docs/` - Depends on: T6

## 4. Verification & Testing

- Lệnh kiểm chứng trong `be_didongviet_nestjs/`:
  - `pnpm lint`
  - `pnpm typecheck`
  - `pnpm test` (và `TZ=UTC pnpm test`)
  - `pnpm build`
- `[Spec-locked Test]` bắt buộc:
  - Test tạo đơn với `discountVoucher: 99999999` từ client -> tổng tiền đơn phải tính theo giá DB.
  - Test concurrent `Promise.all` 2 đơn hàng giành 1 máy cuối cùng trong kho / 1 suất FlashSale -> 1 thành công, 1 rollback.
  - Test Return URL giả `?orderId=xxx&resultCode=0` bị từ chối cập nhật `isPaid`.
  - Test MoMo IPN sai `amount` trả `400`, gọi IPN thành công 2 lần giữ nguyên trạng thái idempotent.

## 5. Risks & Rollback

- **Rủi ro:** MongoDB standalone (không chạy Replica Set) không hỗ trợ Multi-Document Transaction (`session.startTransaction()`). *Giảm thiểu:* Chuẩn hóa tài liệu setup MongoDB Replica Set local (`rs.initiate()`) hoặc cấu hình fallback atomic conditional `findOneAndUpdate` trong Repository test.
- **Rollback:** Chưa tắt `be_didongviet_expressjs` cho tới khi kiểm chứng chéo với FE Admin (Plan 5–6) và FE Shop (Plan 7–8) hoàn tất.

## Changelog

- 2026-12-06: Khởi tạo `plan4.md` chi tiết cho `Gemini 4 Hydrogen (Medium)`; cập nhật lệnh verify sang `pnpm`.
- 2026-12-06: Bổ sung `BranchScopeGuard` cho `Order` & `Analytics` (`branch_manager`), auto-fallback `defaultBranchId` khi 1 chi nhánh, và nối lại `orderHistory` trong `AccountService.getProfile`.

## Execution Log

- **2026-12-07:** Đã xử lý dứt điểm các finding **R1–R7** của `review4.md` và verify lại `lint`, `typecheck`, `build`, `TZ=UTC pnpm test` (**33/33 suites, 179/179 tests** PASS).
- **2026-12-06:** Hoàn tất toàn bộ T1–T7:
  - Migrate `Voucher`, `Cart`, `Order`, `Payment`, `Analytics` sang `be_didongviet_nestjs/` (`SalesModule`, `AnalyticsModule`) và đăng ký trong `AppModule`.
  - Bổ sung `AccountRole.BRANCH_MANAGER`, `Account.assignedBranch`, `BranchScopeGuard`, `@ScopedBranchId`, và nối lại `orderHistory` trong `AccountService.getProfile`.
  - Vá toàn bộ lỗ hổng tài chính/concurrency/timezone/RBAC: server-side pricing (`OrderPricingService`), Mongoose transaction + atomic inventory/FlashSale/voucher updates, `BranchScopeGuard` + ownership matrix, MoMo/VNPay fail-closed secrets + strict HMAC Return URL + idempotent IPN, `VnDateHelper` (`+07:00`).
  - Independent Review Gate (`Gemini 4 Hydrogen - High`) xác nhận `APPROVED` sau khi xử lý 8 Blockers (`B1–B8`).
  - Verify dưới `TZ=UTC`: `pnpm lint`, `pnpm typecheck`, `pnpm build`, và `pnpm test` (**32/32 suites, 172/172 tests**, gồm `test/testcases-parity.e2e-spec.ts` TC01–TC30) đều PASS.
