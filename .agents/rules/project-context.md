---
trigger: model_decision
description: Bối cảnh nghiệp vụ, kiến trúc tổng thể, danh sách app và các bất biến hệ thống của dự án OmniShop (chỉ nạp khi cần hiểu domain hoặc onboarding).
---

# Project Context — OmniShop (White-Label E-Commerce Platform)

> Tài liệu ngữ cảnh nghiệp vụ và kiến trúc đặc thù giúp giảm quét lại repo ở mỗi phiên mới.

## 1. Mục tiêu sản phẩm & Domain cốt lõi

- **Tên dự án:** OmniShop — Nền tảng thương mại điện tử đa ngành hàng (White-label E-Commerce)
- **Bài toán & Đối tượng người dùng:** Nền tảng thương mại điện tử đa ngành hàng **OmniShop** (White-label Single-Shop hỗ trợ 1 chi nhánh & đa chi nhánh) tại Việt Nam. Gồm 2 nhóm đối tượng chính: Khách hàng mua sắm/tra cứu/đánh giá/xác thực HSSV trên Storefront, và Nhân viên/Admin (`staff`, `branch_manager`, `admin`) vận hành đơn hàng, kho theo chi nhánh, sản phẩm, voucher, flash sale, CMS, cấu hình thương hiệu (`StoreSettings`) và báo cáo doanh thu.

## 2. Cấu trúc ứng dụng & Môi trường

| Ứng dụng / Service | Thư mục | Stack | Port dev | Trạng thái & Vai trò |
| :--- | :--- | :--- | :---: | :--- |
| `fe-shop` | `fe-nextjs-omnishop/` | Next.js 16 (App Router, RSC), React 19, TypeScript, Tailwind v4, shadcn/ui (`radix-nova`), Zustand | `3000` | Storefront White-label đa ngành hàng |
| `fe-admin` | `fe-react-omnishop-admin/` | React 19 + Vite, TypeScript, Tailwind v4, shadcn/ui (`radix-nova`), TanStack Query, React Router, Zod | `5173` | Admin Portal White-label |
| `be-nestjs` | `be-nestjs-omnishop/` | NestJS, TypeScript, `@nestjs/mongoose`, Repository Pattern, Class DTO (`class-validator`), Jest | `5000` | Backend API White-label |
| `be-express` | `be_didongviet_expressjs/` | Node.js ESM (`#imports`), Express 5, Mongoose 9, Multer, Sharp, Nodemailer | `5000` | Legacy tham chiếu trong giai đoạn chuyển đổi sang NestJS |

## 3. Bất biến hệ thống & Quy tắc nghiệp vụ trọng yếu

1. **Múi giờ & Tiền tệ:** Chuẩn `Asia/Ho_Chi_Minh` (`GMT+7`); cấm `setHours(0,0,0,0)` local hay `toISOString().split('T')[0]`. Tiền tệ VNĐ lưu/tính bằng số nguyên làm tròn server-side; cấm tin tưởng `discountDMember`, `tradeInBonus`, `discountVoucher`, `shippingPrice` từ client khi tạo `Order`.
2. **Auth & RBAC (3 vai trò: `user`, `staff`, `admin`):**
   - Google OAuth bắt buộc verify ID Token phía Backend (không tin tưởng email/googleId thô từ client).
   - `Session.userId` tham chiếu `'Account'`; `JwtAuthGuard` từ chối user `null` hoặc `isDeleted: true`.
   - Toàn bộ route quản trị (`Inventory`, `Analytics`, `Account admin`, `Product admin`, `FlashSale admin`, `Voucher admin`, `Banner write/upload`, `Order DELETE/status/deliver`) khóa đúng `admin` / `staff`; action user trên `Order` (`cancel`, `receive`, `return`) kiểm tra ownership `order.user`.
3. **Thanh toán & Tồn kho nguyên tử:**
   - Return URL (`VNPay`/`MoMo`) tuyệt đối không tự đánh dấu `isPaid = true` nếu chưa verify chữ ký HMAC; chỉ IPN đã verify HMAC + khớp `amount` + idempotent (`isPaid: false`) mới chốt thanh toán.
   - Trừ kho `Inventory` theo `(product, sku, branch)` và tăng `FlashSale.soldCount` phải dùng MongoDB Transaction + điều kiện nguyên tử; hoàn kho khi hủy đơn trạng thái `Chờ xác nhận` (`orderStatus`).
4. **API Contract, Media & Design Tokens:**
   - Prefix `/api/v1/*`, envelope `{ success, message, data }` (hoặc `pagination` / fields tương thích FE).
   - Toàn bộ upload media (sản phẩm, avatar, review, return, HSSV, banner) tập trung qua Backend `/uploads/*` (kiểm tra magic bytes + giới hạn dung lượng).
   - UI dùng `shadcn/ui` phong cách **`radix-nova` (Radix UI + `asChild`)**, icon thống nhất `lucide-react`, màu thương hiệu `--primary` / `--color-brand-primary` (`fe-nextjs-omnishop`) và `--color-didongviet-red` / `--primary` (`fe-react-omnishop-admin`) trong `globals.css`.

## 4. Bản đồ tài liệu sống

- Tổng quan kiến trúc & đặc tả: [.agents/docs/SRS_SDD.md](.agents/docs/SRS_SDD.md)
- Đặc tả theo ứng dụng: [.agents/docs/srs_sdd/srs_sdd_be.md](.agents/docs/srs_sdd/srs_sdd_be.md), [.agents/docs/srs_sdd/srs_sdd_fe_shop.md](.agents/docs/srs_sdd/srs_sdd_fe_shop.md), [.agents/docs/srs_sdd/srs_sdd_fe_admin.md](.agents/docs/srs_sdd/srs_sdd_fe_admin.md)
- Từ điển dữ liệu (16 collections + 1 subschema): [.agents/docs/DATABASE_DICTIONARY.md](.agents/docs/DATABASE_DICTIONARY.md)
- Bản đồ định vị mã nguồn: [.agents/docs/CODEBASE_ATLAS.md](.agents/docs/CODEBASE_ATLAS.md)
- Nhật ký thay đổi: [.agents/docs/CHANGELOG.md](.agents/docs/CHANGELOG.md)
