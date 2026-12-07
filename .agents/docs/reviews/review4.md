# Review 4: Chuyển Đổi `Sales` & `Analytics` Sang `be_didongviet_nestjs` + Vá Lỗ Hổng Tài Chính & Concurrency

> Plan: .agents/docs/plans/plan4.md | Reviewed: 2026-12-07 | Base: 1f93430 (nhánh `dev`, HEAD `0ef383c`) | Verdict: Request changes

## 1. Tóm tắt

- Quá trình migrate 5 module `Voucher`, `Cart`, `Order`, `Payment`, `Analytics` sang `be_didongviet_nestjs` đạt chất lượng kiến trúc tốt: tuân thủ Layered Architecture (`Controller -> Service -> Repository`), không có `parseFloat`, `any`, `@ts-ignore`, `console.log` hay file production nào vượt ngưỡng 300 dòng (tối đa 282 dòng tại `order-lifecycle.service.ts`).
- Các bản vá bảo mật cốt lõi của Plan 4 (server-side pricing, atomic inventory/FlashSale/voucher global limit, `BranchScopeGuard`, fail-closed payment secrets, Return URL verify HMAC read-only, MoMo/VNPay IPN kiểm tra `amount` + idempotent, `VnDateHelper` `+07:00`) đã được hiện thực đầy đủ và vượt qua toàn bộ 32 test suites / 172 tests dưới `TZ=UTC`, cùng `lint`, `typecheck` và `build`.
- Tuy nhiên vẫn còn **4 vấn đề mức Major** (thanh toán đơn đã hủy/trả hàng ở `PaymentService`, race condition `maxUsagePerUser` của voucher, `PUT /orders/:id/deliver` bỏ qua state machine, và tài liệu `.agents/docs/` chưa đồng bộ hoàn toàn) cùng **3 vấn đề Minor**, nên cần chỉnh sửa trước khi duyệt cuối.

## 2. Đối chiếu với Plan

| Task | Trạng thái | Ghi chú |
| :--- | :--- | :--- |
| T1 (`voucher/**`) | Đạt | Đủ Schema, Repository, Service, `VoucherCalculatorService` (copy mảng `hssvTiers` trước khi sort), Controller/AdminController (đăng ký `VoucherAdminController` trước `VoucherController`), DTO (`IsExpiryAfterStartConstraint`, `HssvTierDto`), `voucher.service.spec.ts` pass. |
| T2 (`cart/**`) | Đạt | Tách query khỏi controller (`CartRepository`), `CartService` (247 dòng `< 250`), `cart-pricing.helper.ts` dùng `VnDateHelper`, DTOs đầy đủ, `cart.service.spec.ts` pass. |
| T3 (`order/**`, `account.service.ts`) | Thiếu | Đạt các hạng mục chính (3 index, server pricing, transaction, `orderHistory`, `order-security.spec.ts`), nhưng còn race condition cho `maxUsagePerUser` (R2) và `updateOrderToDelivered` bỏ qua state machine (R3). |
| T4 (`payment/**`) | Thiếu | Đạt fail-closed config, Return URL verify HMAC read-only, MoMo/VNPay IPN check `amount` + idempotency, `formatVnPayDate` GMT+7; thiếu chặn đơn `CANCELLED`/`RETURNED` trong `findPayableOrder` (R1). |
| T5 (`analytics/**`) | Đạt | Tách thành `AnalyticsRepository` (224), `StockAnalyticsRepository` (202), `RevenueAnalyticsService` (145), `StockAnalyticsService` (181), `AnalyticsController` (87), DTO (65) — mọi file `< 280` dòng; mở `ADMIN` + `BRANCH_MANAGER` kèm `BranchScopeGuard`, `analytics.service.spec.ts` pass dưới `TZ=UTC`. |
| T6 (`app.module.ts`, `testcases-parity.e2e-spec.ts`) | Đạt | Đã đăng ký `SalesModule`, `AnalyticsModule` vào `AppModule`; kiểm chứng đủ 30/30 kịch bản `TESTCASES.md` (TC01–TC30) pass (lưu ý test chạy với mocked repositories). |
| T7 (Verify & Docs) | Thiếu | Toàn bộ verify (`lint`, `typecheck`, `test`, `build`), `forbidParseFloatDirs`, `noAny`, `maxFileLines` cho code production đều đạt; nhưng `.agents/docs/` còn lệch tên controller/service, index `orders`, RBAC `branch_manager` và thống kê test (R4). |

- **File ngoài phạm vi / Deviations:**
  - Commit `1f93430` bổ sung `be_didongviet_nestjs/src/common/guards/branch-scope.guard.ts`, `scoped-branch.decorator.ts`, `guards.module.ts`, `src/common/utils/vn-date.helper.ts`, `src/config/env.validation.ts`, `be_didongviet_nestjs/.env.example`, và cập nhật `flash-sale.repository.ts`, `inventory.repository.ts`, `account.schema.ts` — đều là thành phần hạ tầng hợp lý phục vụ trực tiếp cho các yêu cầu của Plan 4.
  - Không có thay đổi ngoài phạm vi sang `fe_didongviet_admin` hay `fe_didongviet_nextjs` trong commit Plan 4.

## 3. Phát hiện

| ID | Mức độ | Vị trí (`path:line`) | Vấn đề | Hướng xử lý |
| :--- | :--- | :--- | :--- | :--- |
| **R1** | **Major** | `be_didongviet_nestjs/src/modules/sales/payment/payment.service.ts:22-34` | `findPayableOrder` không kiểm tra `order.orderStatus === OrderStatus.CANCELLED \|\| order.orderStatus === OrderStatus.RETURNED` (trong khi `updateOrderToPaid` và `atomicMarkPaid` đều chặn). Khách hàng vẫn tạo được link MoMo/VNPay và thanh toán cho đơn đã hủy, dẫn tới mất đồng bộ tiền/trạng thái khi IPN về. | Bổ sung điều kiện từ chối đơn `CANCELLED` / `RETURNED` bằng `BadRequestException` trong `findPayableOrder` và thêm test case vào `payment-security.spec.ts`. |
| **R2** | **Major** | `be_didongviet_nestjs/src/modules/sales/order/order-pricing.service.ts:53-59,147-158`; `be_didongviet_nestjs/src/modules/sales/voucher/repositories/voucher.repository.ts:57-67` | `calculateOrderPricing` nhận `session` nhưng không truyền vào `VoucherCalculatorService.calculateDiscount` -> `countUserVoucherUsage`. Ngoài ra `incrementUsedCountIfAvailable` chỉ bảo vệ nguyên tử tổng lượt `usageLimit`, chưa khóa nguyên tử theo `maxUsagePerUser`, nên 2 request `POST /orders` song song từ cùng 1 user vẫn có thể vượt giới hạn `maxUsagePerUser`. | Truyền `session` xuống `countUserVoucherUsage` và bổ sung cơ chế khóa/đếm nguyên tử theo `(voucherCode, userId)` (hoặc bản ghi usage trong transaction) + bổ sung concurrency test cho `maxUsagePerUser` trong `order-security.spec.ts`. |
| **R3** | **Major** | `be_didongviet_nestjs/src/modules/sales/order/order-lifecycle.service.ts:229-254` | `updateOrderToDelivered` (`PUT /orders/:id/deliver`) chỉ chặn `CANCELLED` và `RETURNED`, cho phép nhảy cóc từ `Chờ xác nhận` thẳng sang `Đã giao` (trái với state machine ở `updateOrderStatus` / TC16 và bỏ qua bước tạo vận đơn GHN) cũng như cho phép gọi lại trên đơn đã `Đã giao` làm ghi đè `deliveredAt`. | Siết kiểm tra chuyển trạng thái hợp lệ (chỉ từ `Đang giao` hoặc chặn nếu đã `Đã giao`) hoặc ủy quyền thống nhất qua `updateOrderStatus(..., { status: OrderStatus.DELIVERED }, scopedBranchId)`. |
| **R4** | **Major** | `.agents/docs/CODEBASE_ATLAS.md:23,25`; `.agents/docs/DATABASE_DICTIONARY.md:22-24,69`; `.agents/docs/SRS_SDD.md:40-44`; `.agents/docs/CHANGELOG.md:17` | Tài liệu chưa đồng bộ hoàn toàn với mã nguồn Plan 4: `CODEBASE_ATLAS.md` ghi nhầm `order.admin.controller.ts`, `order.service.ts`, `voucher.user.controller.ts`; `DATABASE_DICTIONARY.md` thiếu đường dẫn schema NestJS cho `carts`/`orders`/`vouchers` và liệt kê index `{ 'shippingAddress.phone': 1 }` nhưng `order.schema.ts:234-236` chưa có; `SRS_SDD.md` thiếu role `branch_manager` ở bảng RBAC; `CHANGELOG.md` ghi `32/32 tests pass` thay vì `32 suites / 172 tests`. | Đồng bộ lại các file docs trên (và bổ sung index `{ 'shippingAddress.phone': 1 }` vào `OrderSchema` nếu giữ tra cứu theo SĐT trên tập dữ liệu lớn). |
| **R5** | **Minor** | `be_didongviet_nestjs/src/modules/sales/order/order-pricing.service.ts:120-123`; `be_didongviet_nestjs/src/modules/catalog/product/schemas/product.schema.ts:100-101` | `Product.discountDMember` có `default: 1` nên không bao giờ là `undefined`/`null`; biểu thức `product.discountDMember ?? getMemberDiscountRate(...)` làm hàm `getMemberDiscountRate` (`GOLD` 2%, `DIAMOND` 3%) gần như không bao giờ được kích hoạt với sản phẩm mặc định. | Làm rõ quy tắc ưu tiên giữa chiết khấu theo sản phẩm (`product.discountDMember`) và theo hạng thành viên (`membershipLevel`), tránh để dead branch/code. |
| **R6** | **Minor** | `be_didongviet_nestjs/src/modules/sales/order/order-return.service.ts:77-97`; `be_didongviet_nestjs/src/modules/sales/payment/payment.service.ts:160,183` | `requestOrderReturn` không dọn các file ảnh/video đã lưu trên đĩa nếu một file phía sau fail `ensureValidMedia`, và `dto.images`/`dto.videos` khi truyền JSON string chưa kiểm tra định dạng URL/path. Tại `payment.service.ts`, `handleVNPayReturn` và `handleMoMoReturn` thiếu `Types.ObjectId.isValid(orderId)` trước `findById` (khác với 2 hàm IPN). | Bọc `try/catch` dọn file tạm trong `requestOrderReturn`, validate URL/path string cho `dto.images`/`dto.videos`, và thêm `Types.ObjectId.isValid(orderId)` ở 2 hàm Return URL. |
| **R7** | **Minor** | `cart.repository.ts:78-93`; `order-query.service.ts:130`; `stock-analytics.service.ts:87-107`; `order-security.spec.ts` (406 dòng); `testcases-parity.e2e-spec.ts` (450 dòng) | (1) `pullOrderedItems` xóa theo `product` (có thể xóa nhầm variant khác chưa mua) và không cập nhật lại `totalPrice`/`finalPrice` trên DB sau `$pull`; (2) `checkoutPreview` chưa loại field `flashSaleStock` khỏi `orderItems`; (3) `StockAnalyticsService` thiếu màu/zero-fill cho `MOMO` trong `channels` và cộng `oldStockCount` (tập con) vào `totalStock`; (4) 2 file spec vượt 300 dòng (dù là file test). | Tinh chỉnh `pullOrderedItems` theo `(product, variantId)` + recalculation khi cần, loại `flashSaleStock` ở `checkoutPreview`, bổ sung `MOMO` vào `CHANNEL_COLORS` và tách nhỏ 2 file spec khi bảo trì. |

## 4. Kết quả Verification

| Lệnh (`be_didongviet_nestjs/`) | Kết quả | Khớp với báo cáo Executor? |
| :--- | :--- | :--- |
| `pnpm lint` | Pass (exit 0) | Khớp |
| `pnpm typecheck` | Pass (exit 0) | Khớp |
| `TZ=UTC pnpm test` | Pass — **32/32 suites, 172/172 tests** | Khớp |
| `pnpm build` | Pass (exit 0) | Khớp |
| Code guards (`parseFloat`, `any`, `@ts-ignore`, `console.log`, `TODO`, line count) | 0 vi phạm trong `modules/sales`, `modules/analytics`, `common/guards`, `common/utils`; file production tối đa 282 dòng | Khớp |

## 5. Kiểm tra Tài liệu

- `.agents/docs/SRS_SDD.md`: Đã cập nhật mục `Document History` cho Plan 4, nhưng bảng RBAC (`:40-44`) chưa cập nhật vai trò `branch_manager`.
- `.agents/docs/srs_sdd/srs_sdd_be.md`: Đã cập nhật dòng Baseline (`:3`) và mô tả lỗi Plan 4 (`:22-26`).
- `.agents/docs/CODEBASE_ATLAS.md`: Đã cập nhật `BranchScopeGuard` (`:9`) và nhánh NestJS (`:22-26`), nhưng còn sai tên file controller/service ở `Order` (`:23`) và `Voucher` (`:25`).
- `.agents/docs/DATABASE_DICTIONARY.md`: Đã thêm `assignedBranch` & `branch_manager` ở `accounts` (`:38`) và 3 index ở `orders` (`:69`), nhưng bảng tổng quan STT 10–12 (`:22-24`) thiếu đường dẫn schema NestJS và index `{ 'shippingAddress.phone': 1 }` (`:69`) chưa có trong `order.schema.ts`.
- `.agents/docs/CHANGELOG.md`: Đã ghi nhận Plan 4 (`:13-17`), nhưng dòng `:17` viết `32/32 tests pass` thay vì `32/32 suites, 172/172 tests`.

## 6. Open Questions

1. Bộ test `test/testcases-parity.e2e-spec.ts` và các `*-security.spec.ts` hiện kiểm chứng bằng mocked repositories/sessions; các hành vi phụ thuộc MongoDB Replica Set thật (như multi-document transaction rollback thực tế, `$expr` atomic update, và execution order của `ValidationPipe` trên HTTP request) chưa được chạy qua e2e test với MongoDB instance thật.
2. Về nghiệp vụ D.Member (`R5`): cần xác nhận ưu đãi giảm giá thành viên được quyết định bởi `Product.discountDMember`, theo hạng `Account.membershipLevel`, hay lấy giá trị lớn hơn (`Math.max`) giữa hai mức.

## 7. Verdict & Bước tiếp theo

- **Verdict:** **Request changes** (4 Major: R1, R2, R3, R4; 3 Minor: R5, R6, R7).
- **Bước tiếp theo:** Chạy `/act` (hoặc `/fix` theo phạm vi) để xử lý các finding **R1–R4** (và cân nhắc **R5–R7**), chạy lại full verify (`lint`, `typecheck`, `TZ=UTC pnpm test`, `build`), sau đó chạy `/review plan4` Round 2 để chốt Approve.

## Round 2 - 2026-12-07

> Reviewed: 2026-12-07 | Base: `b589898` (nhánh `dev`) | Verdict: **Approve**

### 1. Tóm tắt
- Toàn bộ **7 phát hiện (4 Major R1–R4, 3 Minor R5–R7)** từ Round 1 đã được xử lý triệt để tại commit `b589898` mà không phát sinh regression hay lỗ hổng mới.
- Toàn bộ lệnh kiểm chứng tại `be_didongviet_nestjs/` dưới `TZ=UTC` đều pass 100% (**33/33 suites, 179/179 tests**), không có file production mới/sửa đổi nào vượt 300 dòng, và hệ thống tài liệu `.agents/docs/` đã đồng bộ khớp với mã nguồn.

### 2. Kiểm chứng xử lý Findings (R1–R7)

| ID | Mức độ | Trạng thái | Kiểm chứng thực tế |
| :--- | :--- | :--- | :--- |
| **R1** | Major | **Fixed** | `payment.service.ts:33-35` đã chặn `OrderStatus.CANCELLED` và `OrderStatus.RETURNED` trong `findPayableOrder`; đã bổ sung test tại `payment-security.spec.ts`. |
| **R2** | Major | **Fixed** | `order-pricing.service.ts:152-165` đã truyền `params.session` xuống `countUserVoucherUsage`; bổ sung `VoucherUsageSchema` (`voucher-usage.schema.ts`, unique index `{ code: 1, userId: 1 }`), `incrementUserUsageIfAvailable` / `decrementUserUsage` (`voucher.repository.ts:123-204`), gọi trong transaction tạo/hủy đơn (`order-lifecycle.service.ts:109-121,193-197`) và test concurrency/WriteConflict tại `voucher.service.spec.ts`. |
| **R3** | Major | **Fixed** | `order-lifecycle.service.ts:247-249` ủy quyền `updateOrderToDelivered` trực tiếp về `updateOrderStatus(orderId, { status: OrderStatus.DELIVERED }, scopedBranchId)`. |
| **R4** | Major | **Fixed** | Đã đồng bộ `CODEBASE_ATLAS.md` (`Order`, `Voucher`), `DATABASE_DICTIONARY.md` (schema paths + `voucherusages`), `order.schema.ts:237` (`{ 'shippingAddress.phone': 1 }`), `SRS_SDD.md` (role `branch_manager`) và `CHANGELOG.md` (`33/33 suites, 179/179 tests`). |
| **R5** | Minor | **Fixed** | `order-pricing.service.ts:122-126` làm rõ quy tắc `product.discountDMember === 0 ? 0 : Math.max(product.discountDMember ?? 0, tierRate)`. |
| **R6** | Minor | **Fixed** | `order-return.service.ts:84-150` bọc `try/catch` dọn file upload tạm khi lỗi và kiểm tra `isSafeMediaUrl`; `payment.service.ts:163,187` bổ sung `Types.ObjectId.isValid(orderId)`. |
| **R7** | Minor | **Fixed** | `cart.repository.ts:78-115` xóa theo `(productId, variantId)` và tính lại tổng tiền; `order-query.service.ts:131` ẩn `flashSaleStock`; `stock-analytics.service.ts:9,94,102,145-159` thêm `MOMO`, bỏ `oldStockCount` khỏi `totalStock`, map `topSales.images`; tách `order-rbac-security.spec.ts` & `testcases-parity.fixtures.ts`. |

### 3. Kết quả Verification (Round 2)

| Lệnh (`be_didongviet_nestjs/`) | Kết quả | Ghi chú |
| :--- | :--- | :--- |
| `pnpm lint` | **PASS** (Exit 0) | Không lỗi/cảnh báo |
| `pnpm typecheck` | **PASS** (Exit 0) | `tsc --noEmit` sạch |
| `$env:TZ='UTC'; pnpm test` | **PASS** (**33/33 suites, 179/179 tests**) | Tăng +1 suite / +7 tests so với Round 1 |
| `pnpm build` | **PASS** (Exit 0) | `nest build` thành công |

### 4. Verdict & Bước tiếp theo
- **Verdict:** **Approve** (0 Blocker, 0 Major, 0 Minor). Plan 4 đạt chuẩn đóng hoàn toàn.
