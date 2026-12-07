# 🏪 OmniShop — Nền tảng thương mại điện tử White-Label đa ngành hàng

**Đồ án tốt nghiệp** — Hệ thống thương mại điện tử toàn diện đa ngành hàng (Single-Shop White-Label hỗ trợ 1 hoặc nhiều chi nhánh), bao gồm quản lý sản phẩm, đơn hàng, khách hàng, thanh toán, vận chuyển và các chương trình khuyến mãi.

---

## 📋 Mục lục

- [Công nghệ sử dụng](#-công-nghệ-sử-dụng)
- [Cấu trúc dự án](#-cấu-trúc-dự-án)
- [Yêu cầu hệ thống (Prerequisites)](#-yêu-cầu-hệ-thống-prerequisites)
- [Hướng dẫn cài đặt](#-hướng-dẫn-cài-đặt)
  - [1. Clone dự án](#1-clone-dự-án)
  - [2. Cài đặt Backend](#2-cài-đặt-backend)
  - [3. Cài đặt Frontend](#3-cài-đặt-frontend)
- [Cấu hình biến môi trường](#-cấu-hình-biến-môi-trường)
- [Import dữ liệu mẫu (Seed Data)](#-import-dữ-liệu-mẫu-seed-data)
- [Chạy dự án](#-chạy-dự-án)
  - [Môi trường Development](#môi-trường-development)
  - [Môi trường Production](#môi-trường-production)
- [Tính năng chính](#-tính-năng-chính)
- [API Endpoints](#-api-endpoints)
- [Liên hệ](#-liên-hệ)

---

## 🚀 Công nghệ sử dụng

### Backend (`be-nestjs-omnishop` — kế thừa từ `be_didongviet_expressjs`)

| Công nghệ | Phiên bản | Mục đích |
|-----------|-----------|----------|
| Node.js | ≥ 20.x | Runtime JavaScript |
| NestJS | 12.x | Backend API Framework (Layered Architecture) |
| MongoDB | 7.x | Cơ sở dữ liệu NoSQL |
| Mongoose | 9.x | ODM cho MongoDB |
| `@nestjs/jwt` + `bcryptjs` | 11.x / 3.x | Xác thực JWT & bảo mật mật khẩu |
| Nodemailer | 7.x | Gửi email OTP |
| Multer + Sharp + FFmpeg | 2.x / 0.34.x | Upload & xử lý ảnh/video |
| Helmet + Throttler | 8.x / 6.x | Bảo mật HTTP headers & Rate Limiting |

### Frontend Storefront (`fe-nextjs-omnishop`)

| Công nghệ | Phiên bản | Mục đích |
|-----------|-----------|----------|
| Next.js | 16.5.x | React framework (App Router, RSC, ISR/Revalidate) |
| React | 19.3.x | UI library |
| TypeScript | 5.x | Kiểu dữ liệu tĩnh (strict, `no-explicit-any: error`) |
| Tailwind CSS | 4.3.x | Utility-first CSS |
| shadcn/ui (`radix-nova`) | — | UI components (Radix UI) |
| Zustand | 5.1.x | Cart state management |
| Lucide React | 1.88.x | Icon library |
| Google Gemini AI / OpenAI | — | Chatbot AI |

### Frontend Admin (`fe-react-omnishop-admin`)

| Công nghệ | Phiên bản | Mục đích |
|-----------|-----------|----------|
| React + Vite | 19.3.x / 8.x | SPA quản trị độc lập |
| React Router | 7.x | Routing & phân quyền theo chi nhánh (`/branch/:branchId/*`) |
| TanStack Query + Zod | 5.x / 4.x | Server state & schema validation |
| Recharts + `xlsx-js-style` + `html2pdf.js` | 3.x / 1.2.x / 0.14.x | Biểu đồ thống kê & xuất Excel/PDF |

---

## 📁 Cấu trúc dự án

```
OmniShop/
├── be-nestjs-omnishop/             # Backend API chính (NestJS 12 + MongoDB/Mongoose)
│   ├── src/
│   │   ├── common/                   # Guards, Filters, Interceptors, Pipes, RevalidateService
│   │   ├── modules/                  # Domain modules (auth-user, catalog, cms, fulfillment, sales, analytics)
│   │   └── main.ts                   # Entry point (:5000, prefix /api/v1)
│   └── .env.example                  # Mẫu biến môi trường
│
├── be_didongviet_expressjs/          # Backend Legacy (Express.js, giữ tham chiếu & seed data)
│   └── ...
│
├── fe-nextjs-omnishop/             # Storefront Khách hàng (Next.js 16.5 App Router + RSC)
│   ├── src/
│   │   ├── app/
│   │   │   ├── (auth)/               # 7 trang đăng nhập, đăng ký, OTP, Google Login
│   │   │   ├── (shop)/               # Trang mua sắm RSC + SEO Metadata + Cart/Checkout/Profile
│   │   │   └── api/                  # 25 BFF Route Handlers
│   │   ├── features/                 # Feature modules (auth, blogs, cart, categories, chatbot, checkout, contact, home, orders, products, profile, vouchers)
│   │   ├── components/               # Layout & Chatbot UI
│   │   ├── lib/                      # fetchWithAuth, serverFetchJson, auth-guard, revalidate
│   │   ├── proxy.ts                  # Route protection (/profile/*, /checkout/*)
│   │   └── types/                    # TypeScript definitions
│   └── .env.example                  # Mẫu biến môi trường
│
├── fe-react-omnishop-admin/              # Admin Portal độc lập (React 19 + Vite 8 + shadcn/ui)
│   ├── src/
│   │   ├── app/                      # Router, BranchScopeContext, ProtectedAdminRoute
│   │   ├── features/                 # 14 module quản trị + auth
│   │   └── lib/                      # http-client (single-flight refresh), vn-date
│   └── .env.example                  # Mẫu biến môi trường
│
└── README.md                         # Tài liệu tổng quan monorepo
```

---

## ✅ Yêu cầu hệ thống (Prerequisites)

Trước khi cài đặt, máy tính của bạn cần có:

| Công cụ | Phiên bản tối thiểu | Tải về |
|---------|---------------------|--------|
| **Node.js** | ≥ 20.x LTS | [nodejs.org](https://nodejs.org) |
| **pnpm** | ≥ 9.x (`corepack enable`) | [pnpm.io](https://pnpm.io) |
| **MongoDB** | ≥ 7.x | [mongodb.com](https://www.mongodb.com/try/download/community) |
| **Git** | ≥ 2.x | [git-scm.com](https://git-scm.com) |
| **MongoDB Compass** (khuyến nghị) | — | [mongodb.com/products/compass](https://www.mongodb.com/products/compass) |

> **Ghi chú:** Có thể sử dụng **MongoDB Atlas** (cloud) thay vì cài MongoDB local. Đăng ký miễn phí tại [mongodb.com/atlas](https://www.mongodb.com/atlas).

### Kiểm tra phiên bản đã cài đặt

Mở Terminal (Command Prompt / PowerShell) và chạy:

```bash
node --version    # Ví dụ: v20.18.0
npm --version     # Ví dụ: 10.8.0
git --version     # Ví dụ: 2.45.0
mongod --version  # Ví dụ: 7.0.0 (nếu cài MongoDB local)
```

---

## 📥 Hướng dẫn cài đặt

### 1. Clone dự án

> Bạn tải source code dưới dạng ZIP và giải nén.

### 2. Cài đặt Backend

```bash
# 1. Backend NestJS
cd be-nestjs-omnishop
pnpm install
cp .env.example .env

# 2. Frontend Storefront (Next.js)
cd ../fe-nextjs-omnishop
pnpm install
cp .env.example .env

# 3. Frontend Admin (React + Vite)
cd ../fe-react-omnishop-admin
pnpm install
cp .env.example .env
```

---

## 🔐 Cấu hình biến môi trường

### Backend (`be-nestjs-omnishop/.env`)

| Biến | Bắt buộc | Mô tả | Giá trị mẫu |
|------|----------|-------|-------------|
| `NODE_ENV` | ✅ | Môi trường chạy | `development` |
| `PORT` | ❌ | Cổng server (mặc định 5000) | `5000` |
| `BASE_URL` | ❌ | Base URL cho ảnh | `http://localhost:5000` |
| `MONGODB_CONNECTION_STRING` | ✅ | Chuỗi kết nối MongoDB | `mongodb://localhost:27017/omnishop` |
| `ACCESS_TOKEN_SECRET` | ✅ | Khóa bí mật JWT | — |
| `CLIENT_URL` / `ADMIN_URL` / `CORS_ORIGINS` | ✅ | Origin của Storefront & Admin Portal | `http://localhost:3000,http://localhost:5173` |
| `GMAIL_USER` / `GMAIL_PASS` | ✅ | Email & mật khẩu ứng dụng Gmail gửi OTP | — |
| `FE_SHOP_REVALIDATE_URL` / `REVALIDATE_SECRET` | ❌ | Webhook On-Demand ISR cho Next.js | `http://localhost:3000/api/revalidate` |
| `MOMO_*` / `VNPAY_*` / `GHN_*` | ❌ | Cấu hình MoMo, VNPay, Giao Hàng Nhanh | — |

### Storefront (`fe-nextjs-omnishop/.env`)

| Biến | Bắt buộc | Mô tả | Giá trị mẫu |
|------|----------|-------|-------------|
| `NEXT_PUBLIC_API_URL` | ❌ | URL gốc Backend (mặc định `http://localhost:5000`) | `http://localhost:5000` |
| `OPENAI_API_KEY` | ❌ | API key cho Chatbot (nếu bật AI) | — |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | ❌ | Google OAuth | — |
| `REVALIDATE_SECRET` | ❌ | Secret xác thực `POST /api/revalidate` | — |

### Admin Portal (`fe-react-omnishop-admin/.env`)

| Biến | Bắt buộc | Mô tả | Giá trị mẫu |
|------|----------|-------|-------------|
| `VITE_API_URL` | ❌ | URL gốc Backend (mặc định `http://localhost:5000`) | `http://localhost:5000` |

---

## 🌱 Import dữ liệu mẫu (Seed Data)

Dự án cung cấp script seed data để tạo dữ liệu mẫu bao gồm:
- **Tài khoản admin** (để đăng nhập trang quản trị)
- **Danh mục sản phẩm** (Điện thoại, Laptop, Tablet, Phụ kiện...)
- **Sản phẩm mẫu** (iPhone 16 Pro Max, Samsung Galaxy S25, OPPO Find X8...)
- **Chi nhánh cửa hàng** (các chi nhánh cửa hàng mẫu theo khu vực)
- **Voucher khuyến mãi** (mã giảm giá)
- **Bài viết Blog** (tin tức công nghệ)

### Cách chạy seed data

```bash
# Di chuyển vào thư mục Backend
cd be_didongviet_expressjs

# Chạy script seed
npm run seed
```

> **Lưu ý:** Script seed sẽ xóa toàn bộ dữ liệu cũ trước khi thêm dữ liệu mới. Chỉ chạy khi lần đầu cài đặt hoặc muốn reset dữ liệu.

### Dữ liệu mẫu sẽ được tạo

| Dữ liệu | Số lượng | Chi tiết |
|---------|----------|----------|
| Tài khoản Admin | 1 | `admin@omnishop.vn` (hoặc tài khoản seed trong DB) |
| Tài khoản User | 2 | Người dùng thử nghiệm |
| Danh mục | 6 | Điện thoại, Laptop, Tablet, Đồng hồ, Phụ kiện, Máy cũ |
| Sản phẩm | 10+ | iPhone, Samsung, OPPO, Xiaomi... (mỗi sản phẩm có nhiều variants) |
| Chi nhánh | 5 | Hồ Chí Minh, Hà Nội, Đà Nẵng, Cần Thơ, Hải Phòng |
| Voucher | 4 | Mã giảm giá các loại |
| Blog | 3 | Bài viết tin tức công nghệ |

---

## 🏃 Chạy dự án

### Môi trường Development

Chạy **Backend NestJS** (Terminal 1):

```bash
cd be-nestjs-omnishop
pnpm start:dev
```

Server API chạy tại: `http://localhost:5000/api/v1`

Chạy **Storefront Next.js** (Terminal 2):

```bash
cd fe-nextjs-omnishop
pnpm dev
```

Storefront chạy tại: `http://localhost:3000`

Chạy **Admin Portal** (Terminal 3):

```bash
cd fe-react-omnishop-admin
pnpm dev
```

Admin Portal chạy tại: `http://localhost:5173`

### Môi trường Production

```bash
# Backend NestJS
cd be-nestjs-omnishop && pnpm build && pnpm start:prod

# Storefront Next.js
cd fe-nextjs-omnishop && pnpm build && pnpm start

# Admin Portal (build static)
cd fe-react-omnishop-admin && pnpm build
```

> **Lưu ý Production:** Đảm bảo đã cấu hình đúng các biến môi trường cho production (MongoDB Atlas, domain thật, HTTPS...).

---

## ✨ Tính năng chính

### 👤 Người dùng (Front-end)
- 🛍️ Xem danh mục sản phẩm, tìm kiếm, lọc sản phẩm
- 📱 Xem chi tiết sản phẩm (nhiều màu sắc, dung lượng)
- 🛒 Giỏ hàng, áp dụng voucher giảm giá
- 💳 Thanh toán (COD, VNPAY, MOMO)
- 📦 Tra cứu đơn hàng, hủy đơn, trả hàng
- ⭐ Đánh giá sản phẩm
- 🎓 Xác thực sinh viên (ưu đãi thành viên / HSSV)
- 🤖 Chatbot AI hỗ trợ tư vấn
- 📰 Tin tức công nghệ (Blog)

### 🔧 Quản trị (Admin)
- 📊 Dashboard thống kê (doanh thu, đơn hàng, tồn kho)
- 📦 Quản lý sản phẩm (thêm/sửa/xóa, variants, hình ảnh)
- 🏷️ Quản lý danh mục
- 📋 Quản lý đơn hàng (xác nhận, giao hàng, trả hàng)
- 👥 Quản lý người dùng
- 🏪 Quản lý chi nhánh, tồn kho
- 🎫 Quản lý voucher, flash sale
- 📝 Quản lý blog, đánh giá
- 📄 Xuất báo cáo (PDF, Excel)

---

## 🔌 API Endpoints

Backend cung cấp RESTful API với prefix `/api/v1`. Các nhóm API chính:

| Nhóm | Base path | Mô tả |
|------|-----------|-------|
| Auth | `/api/v1/auth` | Đăng nhập, đăng ký, OTP, Google Login |
| Account | `/api/v1/accounts` | Quản lý người dùng |
| Product | `/api/v1/products` | Sản phẩm, variants |
| Category | `/api/v1/categories` | Danh mục sản phẩm |
| Cart | `/api/v1/cart` | Giỏ hàng |
| Order | `/api/v1/orders` | Đơn hàng |
| Voucher | `/api/v1/vouchers` | Mã giảm giá |
| Branch | `/api/v1/branches` | Chi nhánh |
| Review | `/api/v1/reviews` | Đánh giá |
| Blog | `/api/v1/blogs` | Tin tức |
| Contact | `/api/v1/contacts` | Liên hệ |
| Payment | `/api/v1/payment` | Thanh toán (MOMO, VNPAY) |
| GHN | `/api/v1/ghn` | Giao Hàng Nhanh |
| Inventory | `/api/v1/inventory` | Tồn kho |
| FlashSale | `/api/v1/flash-sales` | Flash sale |
| Analytics | `/api/v1/analytics` | Thống kê (admin) |
| StudentProfile | `/api/v1/student-profile` | Hồ sơ sinh viên |
| Banner | `/api/v1/banners` | Banner quảng cáo |

> Xem bản đồ API & cấu trúc chi tiết tại: `.agents/docs/CODEBASE_ATLAS.md` và `be-nestjs-omnishop/src/modules/`.

---

## 📧 Liên hệ

- **Tác giả:** Nguyễn Văn Huy Hoàng
- **Đề tài:** Nền tảng thương mại điện tử White-Label đa ngành hàng OmniShop
- **Công nghệ:** Node.js + NestJS + MongoDB + Next.js + React + Vite + TypeScript + Tailwind CSS

---

> ⚡ **Chúc bạn cài đặt thành công!** Nếu gặp bất kỳ vấn đề gì, hãy kiểm tra lại các bước hoặc liên hệ tác giả để được hỗ trợ.