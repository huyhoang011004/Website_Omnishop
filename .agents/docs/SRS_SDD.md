# TÀI LIỆU ĐẶC TẢ YÊU CẦU & THIẾT KẾ HỆ THỐNG (SRS & SDD)

> Updated: 2026-12-08 | Phạm vi: `be-nestjs-omnishop`, `fe-nextjs-omnishop`, `fe-react-omnishop-admin` (cùng legacy tham chiếu `be_didongviet_expressjs`)

## 1. TỔNG QUAN HỆ THỐNG (SYSTEM CONTEXT)

- **Mục tiêu hệ thống:** Nền tảng thương mại điện tử đa ngành hàng **OmniShop** (chuyển đổi từ hệ thống chuỗi Di Động Việt sang White-label E-Commerce hỗ trợ 1 chi nhánh & đa chi nhánh), phục vụ hai nhóm người dùng: (1) Khách hàng mua sắm, áp mã giảm giá, thanh toán (COD, MoMo, VNPay) và theo dõi đơn hàng; (2) Quản trị viên, Quản lý chi nhánh & Nhân viên vận hành (`admin`, `branch_manager`, `staff`).
- **Tech Stack:** Chi tiết tại [.agents/project.json](../project.json) và [.agents/rules/project-context.md](../rules/project-context.md).

### Topology Hiện Trạng vs Đích (Monorepo)

```mermaid
graph TD
  BrowserShop["Khách hàng (Browser)"] --> NextShop["fe-nextjs-omnishop (Next.js 16 :3000)"]
  BrowserAdmin["Admin / Staff (Browser)"] --> ViteAdmin["fe-react-omnishop-admin (React + Vite + shadcn/ui :5173)"]
  NextShop -- "REST /api/v1/* + BFF" --> Backend["be-nestjs-omnishop (:5000)"]
  ViteAdmin -- "REST /api/v1/* (Bearer + Cookie)" --> Backend
  Backend -- "Mongoose 9" --> MongoDB[("MongoDB")]
  Backend -- "Webhook Revalidate" --> NextShop
  Backend -- "Vận chuyển / Thanh toán / OTP" --> Ext["GHN / MoMo / VNPay / Gmail SMTP"]
```

- **Biến môi trường cần thiết (chỉ tên biến từ `.env.example`, không ghi giá trị):**
  - Backend (`be-nestjs-omnishop/.env.example`): `PORT`, `NODE_ENV`, `BASE_URL`, `CLIENT_URL`, `ADMIN_URL`, `CORS_ORIGINS`, `MONGODB_CONNECTION_STRING`, `ACCESS_TOKEN_SECRET`, `ACCESS_TOKEN_EXPIRES_IN`, `REFRESH_TOKEN_EXPIRES_IN`, `GOOGLE_CLIENT_ID`, `GMAIL_USER`, `GMAIL_PASS`, `EMAIL_FROM_NAME`, `TRUST_PROXY`, `FE_SHOP_REVALIDATE_URL`, `REVALIDATE_SECRET`, `GHN_API_URL`, `GHN_TOKEN`, `GHN_SHOP_ID`, `MOMO_PARTNER_CODE`, `MOMO_ACCESS_KEY`, `MOMO_SECRET_KEY`, `MOMO_ENDPOINT`, `VNPAY_TMN_CODE`, `VNPAY_HASH_SECRET`, `VNPAY_URL`.
  - Frontend Storefront (`fe-nextjs-omnishop/.env.example`): `NEXT_PUBLIC_API_URL`, `NODE_ENV`, `OPENAI_API_KEY`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `REVALIDATE_SECRET`.
  - Frontend Admin (`fe-react-omnishop-admin/.env.example`): `VITE_API_URL`.

## 2. PHÂN TÍCH YÊU CẦU PHẦN MỀM (SRS)

### 2.1. Yêu cầu chức năng theo Phân hệ
- **`FR-01` Xác thực & Tài khoản (`Auth`, `Account`, `StudentProfile`):** Đăng ký OTP Gmail, đăng nhập email/Google, làm mới token, quên/đổi mật khẩu, quản lý hồ sơ + sổ địa chỉ, tải thẻ HSSV & duyệt ưu đãi D.Member (`staffRole`).
- **`FR-02` Danh mục, Sản phẩm & Flash Sale (`Category`, `Product`, `FlashSale`):** Cây danh mục phân cấp (`ancestors`), sản phẩm đa biến thể (`variants[]` + `sku`), tìm kiếm/lọc thương hiệu/sắp xếp giá, thu cũ đổi mới (`tradeInBonus`), khung giờ Flash Sale giới hạn lượt.
- **`FR-03` Kho hàng & Chi nhánh (`Branch`, `Inventory`, `GHN`):** Tồn kho theo `(product, sku, branch)`, phiếu nhập kho (`StockReceipt`), cấu hình ngưỡng cảnh báo sắp hết hàng, tính phí & tạo vận đơn Giao Hàng Nhanh.
- **`FR-04` Giỏ hàng, Đơn hàng, Voucher & Thanh toán (`Cart`, `Order`, `Voucher`, `Payment`):** Giỏ hàng đồng bộ DB + guest Zustand, áp mã giảm giá (fixed, percentage, `hssv_tiered`), tạo đơn hàng giao dịch nguyên tử trừ kho, thanh toán MoMo/VNPay (IPN/Return), đổi trạng thái đơn (`Chờ xác nhận -> Chờ lấy hàng -> Đang giao -> Đã giao`), hủy/trả hàng (trong 7 ngày).
- **`FR-05` CMS & Tương tác (`Banner`, `Blog`, `Contact`, `Review`, `Chatbot`):** Quản lý banner theo 6 vị trí hiển thị, tin tức công nghệ SEO, phiếu liên hệ CSKH, đánh giá kèm ảnh/video sau khi giao hàng (trong 30 ngày), chatbot tư vấn sản phẩm.
- **`FR-06` Thống kê & Báo cáo (`Analytics`):** KPI tổng quan, biểu đồ doanh thu/lợi nhuận theo giờ/ngày/tháng (GMT+7), top bán chạy, xếp hạng chi nhánh, tồn kho thấp/tồn lâu, xuất Excel/PDF.

### 2.2. Vai trò & Phân quyền (RBAC)
| Vai trò | Phạm vi quyền (`be_didongviet_expressjs/src/middlewares/auth.middleware.js`) |
| :--- | :--- |
| `user` | Mua hàng, quản lý giỏ hàng/đơn hàng/đánh giá/hồ sơ cá nhân, gửi yêu cầu HSSV & liên hệ |
| `branch_manager` | Quản lý chi nhánh: toàn bộ quyền `staff` + xem Analytics/Dashboard theo chi nhánh được gán `assignedBranch` qua `BranchScopeGuard` |
| `staff` | Toàn bộ quyền `user` + duyệt HSSV, xử lý đơn hàng (`GET /orders`, `status`, `deliver`), quản lý Blog & Contact (`staffRole`) |
| `admin` | Toàn quyền hệ thống: quản lý Account, Product, Category, Voucher, FlashSale, Banner, Branch, Analytics, xóa đơn/liên hệ (`adminRole`) |

### 2.3. Yêu cầu phi chức năng & Tài liệu chi tiết từng App
- **Múi giờ & Tiền tệ:** `Asia/Ho_Chi_Minh` (`GMT+7`); VNĐ số nguyên tính phía server.
- **Đặc tả chi tiết theo app (Monorepo):**
  - Backend: [srs_sdd/srs_sdd_be.md](srs_sdd/srs_sdd_be.md)
  - Storefront Next.js: [srs_sdd/srs_sdd_fe_shop.md](srs_sdd/srs_sdd_fe_shop.md)
  - Admin SPA: [srs_sdd/srs_sdd_fe_admin.md](srs_sdd/srs_sdd_fe_admin.md)

## 3. THIẾT KẾ HỆ THỐNG (SDD)

### 3.1. Cơ sở dữ liệu (Tổng quan quan hệ)
Chi tiết 16 collections + 1 embedded subschema tại [DATABASE_DICTIONARY.md](DATABASE_DICTIONARY.md).

```mermaid
erDiagram
  Account ||--o{ Session : "has"
  Account ||--o| StudentProfile : "verifies"
  Account ||--o| Cart : "owns"
  Account ||--o{ Order : "places"
  Account ||--o{ Review : "writes"
  Category ||--o{ Product : "contains"
  Product ||--o{ Inventory : "stocked_in"
  Branch ||--o{ Inventory : "holds"
  Branch ||--o{ Order : "fulfills"
  Product ||--o{ StockReceipt : "restocked_by"
  Branch ||--o{ StockReceipt : "receives"
  Order ||--o{ Review : "verified_by"
```

### 3.2. API Contracts & Routes
Xem bản đồ đầy đủ tại [CODEBASE_ATLAS.md](CODEBASE_ATLAS.md) và `srs_sdd/srs_sdd_*.md`.

### 3.3. Luồng xử lý trọng yếu

```mermaid
sequenceDiagram
  actor U as Khách hàng
  participant FE as fe-nextjs-omnishop
  participant BE as be-nestjs-omnishop (/api/v1)
  participant DB as MongoDB
  U->>FE: Đặt hàng (POST /api/orders)
  FE->>BE: POST /api/v1/orders (Bearer token)
  BE->>DB: Start Session + Transaction
  BE->>DB: Kiểm tra FlashSale, trừ Inventory theo (product, sku, branch)
  BE->>DB: Kiểm tra Voucher (usageLimit, maxUsagePerUser) + $inc usedCount
  BE->>DB: Lưu Order + kéo items khỏi Cart
  DB-->>BE: Commit Transaction
  BE-->>FE: 201 Created { success: true, data: order }
```

## 4. ASSUMPTIONS, OPEN QUESTIONS & COVERAGE

- **Coverage:** Đã quét 100% 17 model files, 18 route files, toàn bộ controllers/services/middlewares của `be_didongviet_expressjs` và toàn bộ routes/features/API của `fe_didongviet_nextjs`.
- **Assumptions & Lộ trình nâng cấp:** Các lỗi bảo mật/kiến trúc phát hiện (Google OAuth bypass, Return URL set `isPaid`, Order tin tưởng discount client, Inventory thiếu RBAC, 21 trang `(shop)` là `"use client"`, 440 `any`, file >300 dòng) được lên lộ trình xử lý chi tiết trong `.agents/docs/plans/plan2.md`–`plan8.md`.

## 5. DOCUMENT HISTORY

- 2026-12-08 - Plan 10 (R1–R5) - Sửa chuẩn hóa `resolveImageUrl` cho logo/favicon, cập nhật `/contact` dùng `StoreSettings`, loại bỏ link/copy ngành điện thoại & `D.Member`, hỗ trợ danh mục con ở `HomeSection`, và đồng bộ toàn bộ tài liệu sang tên 3 app OmniShop.
- 2026-12-08 - Plan 10 - Chuyển đổi Storefront `fe-nextjs-omnishop` sang White-label đa ngành hàng (`StoreSettings` theme/metadata/feature flags, `HomeSection[]`, MegaMenu & SEO Category động, Dynamic Variants/Specs, Chatbot đa ngành) và đổi tên 3 app sang `be-nestjs-omnishop`, `fe-react-omnishop-admin`, `fe-nextjs-omnishop`.

- 2026-12-08 - Plan 9 - Chuyển đổi Backend `be_didongviet_nestjs` & Admin `fe_didongviet_admin` sang nền tảng White-label đa ngành hàng (`StoreSettings`, `HomeSection`, Dynamic Variants & Specs, Feature Flags, Script migration idempotent).
- 2026-12-07 - Plan 8 - Chuyển toàn bộ các trang public `(shop)` sang RSC + `metadata`/`generateMetadata` + `<Suspense>`, loại bỏ toàn bộ `any` và khóa `no-explicit-any: 'error'`, bỏ `window.alert/confirm`, tách toàn bộ 14 file > 300 dòng, và hỗ trợ `multiBranchEnabled` ở Checkout.
- 2026-12-06 - Plan 7 - Dọn toàn bộ Admin khỏi `fe_didongviet_nextjs`, nâng cấp hạ tầng `pnpm`/deps và khắc phục bảo mật (`middleware.ts`, `logout`, `POST /api/revalidate`, Google `idToken`, sửa link 404).
- 2026-12-07 - Plan 4 (R1-R7): Xử lý dứt điểm các finding review Plan 4 và đồng bộ docs (CODEBASE_ATLAS, DATABASE_DICTIONARY, SRS_SDD, CHANGELOG).
- 2026-12-07 - Plan 6 (R1-R9) - Xử lý review Plan 6: ESLint 9 flat config, múi giờ +07:00 Flash Sale, contract `bannerSchema`, phân trang server-side Orders, RBAC `branch_manager`, lọc chi nhánh Analytics, `topSales.images` và 38/38 Vitest tests.
- 2026-12-06 - Plan 4 - Chuyển đổi Sales (Voucher, Cart, Order, Payment) & Analytics sang NestJS cùng BranchScopeGuard và các bản vá bảo mật tài chính/concurrency.
- 2026-12-06 - Plan 6 - Chuyển giao & tối ưu 7 module Admin phức tạp (Dashboard, Analytics, Products, Inventory, Orders, FlashSales, Banners) sang fe_didongviet_admin và gắn đủ 14 routes thật + BranchScopeContext.
- 2026-12-06 - Plan 3 (R1-R7) - Khắc phục xử lý video/magic-bytes Review, đồng bộ variant theo SKU trong transaction Product, bảo vệ Blog showAll, bổ sung test và đồng bộ docs.
- 2026-12-06 - Plan 5 (R1-R5) - Hoàn thiện xử lý review Plan 5 (đồng bộ Accounts filter & VN phone regex, chuẩn hóa ngày Voucher GMT+7, chống unhandled rejection ở modals, tách VoucherHssvTiersField & đồng bộ docs).
- 2026-12-06 - Plan 3 - Migrate 10 module Catalog, CMS & Fulfillment sang be_didongviet_nestjs kèm RevalidateService, transaction, Aggregation và bảo mật upload.
- 2026-12-06 - Plan 5 - Khởi tạo fe_didongviet_admin (React 19 + Vite + shadcn/ui + TanStack Query), Auth SPA và 7 module Admin cơ bản.
- 2026-12-06 - Plan 2 (R1-R9) - Hoàn thiện xử lý review Plan 2 (StudentProfile validation/$unset/voucher lookup, AdminUpdateAccountDto address transform, Session revocation, TTL & CORS hardening).
- 2026-12-06 - Plan 2 - Khởi tạo be_didongviet_nestjs (NestJS 12 + Mongoose 9.13) và chuyển đổi domain auth-user (Account, Auth, StudentProfile) kèm vá bảo mật OAuth/Session/Upload.
- 2026-12-06 - Baseline: Chuẩn hóa `.agents/`, gỡ `.clinerules/`, dựng tài liệu baseline monorepo từ mã nguồn thực tế (`14987d0`).
