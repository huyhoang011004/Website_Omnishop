# TỪ ĐIỂN CƠ SỞ DỮ LIỆU (DATABASE DICTIONARY)

> **Hệ quản trị:** MongoDB + Mongoose 9 (`MONGODB_CONNECTION_STRING`)
> **Phạm vi thực tế:** 16 collections độc lập + 1 embedded subschema (`Address`) từ 17 file model trong `be_didongviet_expressjs/src/modules/`
> **Quy chuẩn:** STT liền mạch 1..16.

---

## 1. Tổng Quan Phân Vùng Dữ Liệu

| STT | Collection | Model | Mô Tả Nghiệp Vụ | Mã Nguồn Schema |
| :---: | :--- | :--- | :--- | :--- |
| 1 | `accounts` | `Account` | Tài khoản khách hàng, nhân viên, quản trị viên & địa chỉ nhúng (`Address`) | `be_didongviet_expressjs/src/modules/auth-user/Account/Account.model.js` / `be-nestjs-omnishop/src/modules/auth-user/account/schemas/account.schema.ts` |
| 2 | `sessions` | `Session` | Phiên refresh token (TTL tự xóa theo `expiresAt`, `ref: 'Account'`) | `be_didongviet_expressjs/src/modules/auth-user/Auth/Session.model.js` / `be-nestjs-omnishop/src/modules/auth-user/auth/schemas/session.schema.ts` |
| 3 | `studentprofiles` | `StudentProfile` | Hồ sơ xác thực Học sinh - Sinh viên cho ưu đãi thành viên / HSSV | `be_didongviet_expressjs/src/modules/auth-user/StudentProfile/StudentProfile.model.js` / `be-nestjs-omnishop/src/modules/auth-user/student-profile/schemas/student-profile.schema.ts` |
| 4 | `categories` | `Category` | Danh mục sản phẩm phân cấp cha-con (`parentCategory`, `ancestors[]`) | `be_didongviet_expressjs/src/modules/catalog/Category/Category.model.js:4-51` / `be-nestjs-omnishop/src/modules/catalog/category/schemas/category.schema.ts` |
| 5 | `products` | `Product` | Sản phẩm, hình ảnh (`images[]`), biến thể (`variants[]` + `sku`), giá & trade-in | `be_didongviet_expressjs/src/modules/catalog/Product/Product.model.js:4-82` / `be-nestjs-omnishop/src/modules/catalog/product/schemas/product.schema.ts` |
| 6 | `flashsales` | `FlashSale` | Chiến dịch Flash Sale theo khung giờ (`timeSlots[]`, `duration`) & danh sách sản phẩm | `be_didongviet_expressjs/src/modules/catalog/FlashSale/FlashSale.model.js:3-23` / `be-nestjs-omnishop/src/modules/catalog/flash-sale/schemas/flash-sale.schema.ts` |
| 7 | `branches` | `Branch` | Chi nhánh cửa hàng, tọa độ GeoJSON `2dsphere` & cấu hình lấy hàng GHN | `be_didongviet_expressjs/src/modules/fulfillment/Branch/Branch.model.js:3-20` / `be-nestjs-omnishop/src/modules/fulfillment/branch/schemas/branch.schema.ts` |
| 8 | `inventories` | `Inventory` | Tồn kho theo cặp duy nhất `(sku, branch)` và ngưỡng cảnh báo `lowStockThreshold` | `be_didongviet_expressjs/src/modules/fulfillment/Inventory/Inventory.model.js:4-42` / `be-nestjs-omnishop/src/modules/fulfillment/inventory/schemas/inventory.schema.ts` |
| 9 | `stockreceipts` | `StockReceipt` | Phiếu nhập kho (`SR-YYYY-NNN`), trạng thái `pending/completed/cancelled` | `be_didongviet_expressjs/src/modules/fulfillment/Inventory/StockReceipt.model.js:5-38` / `be-nestjs-omnishop/src/modules/fulfillment/inventory/schemas/stock-receipt.schema.ts` |
| 10 | `carts` | `Cart` | Giỏ hàng theo `user` (unique), tự tính `totalPrice` / `finalPrice` ở pre-save | `be_didongviet_expressjs/src/modules/sales/Cart/Cart.model.js:3-92` / `be-nestjs-omnishop/src/modules/sales/cart/schemas/cart.schema.ts` |
| 11 | `orders` | `Order` | Đơn hàng, snapshot `orderItems[]`, chiết khấu, GHN, thanh toán & trả hàng | `be_didongviet_expressjs/src/modules/sales/Order/Order.model.js:4-98` / `be-nestjs-omnishop/src/modules/sales/order/schemas/order.schema.ts` |
| 12 | `vouchers` | `Voucher` | Mã khuyến mãi (`fixed`, `percentage`, `hssv_tiered`) & giới hạn lượt dùng | `be_didongviet_expressjs/src/modules/sales/Voucher/Voucher.model.js:3-100` / `be-nestjs-omnishop/src/modules/sales/voucher/schemas/voucher.schema.ts` |
| 13 | `banners` | `Banner` | Banner quảng cáo theo 6 vị trí hiển thị & thứ tự ưu tiên | `be_didongviet_expressjs/src/modules/cms/Banner/Banner.model.js:3-32` / `be-nestjs-omnishop/src/modules/cms/banner/schemas/banner.schema.ts` |
| 14 | `blogs` | `Blog` | Tin tức công nghệ, trạng thái nháp/xuất bản, SEO meta & sản phẩm liên quan | `be_didongviet_expressjs/src/modules/cms/Blog/Blog.model.js:5-69` / `be-nestjs-omnishop/src/modules/cms/blog/schemas/blog.schema.ts` |
| 15 | `contacts` | `Contact` | Phiếu liên hệ/CSKH theo chủ đề, trạng thái xử lý & người phụ trách | `be_didongviet_expressjs/src/modules/cms/Contact/contact.model.js:3-56` / `be-nestjs-omnishop/src/modules/cms/contact/schemas/contact.schema.ts` |
| 16 | `reviews` | `Review` | Đánh giá & phản hồi lồng nhau (`parentId`), tự động tính rating trung bình Product | `be_didongviet_expressjs/src/modules/cms/Review/Review.model.js:5-93` / `be-nestjs-omnishop/src/modules/cms/review/schemas/review.schema.ts` |

*(Embedded Subschema: `Address.model.js:2-8` `{ province, district, ward, streetAddress, isDefault }` nhúng trong `Account.address[]`)*

---

## 2. Chi Tiết Fields, Indexes & Hooks Trọng Yếu

### 2.1. Nhóm Auth & User (`accounts`, `sessions`, `studentprofiles`)
- **`accounts` (`Account.model.js`):**
  - Fields: `name`, `email` (unique, lowercase), `password` (minlength 6 — `select: false`), `avatar`, `phone` (unique, sparse), `googleId` (unique, sparse), `address[]` (`AddressSchema`), `role` (`'user' | 'admin' | 'staff' | 'branch_manager'`, default `'user'`), `assignedBranch` (ref `Branch`, optional for branch managers), `membershipLevel` (`'Tiêu chuẩn' | 'Bạc' | 'Vàng' | 'Kim cương'`), `isVerified` (Boolean), `otpCode`, `otpExpires`, `isDeleted` (Boolean), `deletedAt` (Date).
  - Indexes & Virtuals: TTL index `{ deletedAt: 1 }` (`expireAfterSeconds: 5184000` — 60 ngày); virtual `orderHistory` $\rightarrow$ `Order.user`.
- **`sessions` (`Session.model.js`):**
  - Fields: `userId` (ObjectId — **cảnh báo lỗi hiện tại:** `ref: 'User'` sai với `'Account'`, cần sửa sang `'Account'`), `refreshToken` (unique), `expiresAt` (Date).
  - Indexes: `userId`, `refreshToken` (unique), TTL `{ expiresAt: 1 }` (`expireAfterSeconds: 0`).
- **`studentprofiles` (`StudentProfile.model.js`):**
  - Fields: `userId` (ObjectId, unique, ref `Account`), `studentCardImage`, `studentIdCard`, `schoolName`, `isHSSVVerified` (`'Chưa xác thực' | 'Đang chờ' | 'Đã xác thực' | 'Bị từ chối'`), `rejectedReason`.

### 2.2. Nhóm Catalog (`categories`, `products`, `flashsales`)
- **`categories` (`Category.model.js` / `category.schema.ts`):**
  - Fields: `name` (unique), `description`, `parentCategory` (self ref), `ancestors[]` (ref `Category`), `image`, `brands[]`, `variantAttributes[]`, `specTemplates[]`, `iconName`, `seoTitle`, `seoContent`, `faqs[]` (`{ question, answer }`), `displayOrder`, `isActive`, `slug` (unique, index). Pre-save tạo `slug`.
- **`products` (`Product.model.js` / `product.schema.ts`):**
  - Fields: `name` (index), `images[]` (`{ url, isUploaded, isThumbnail, alt }`), `video`, `category` (ref `Category`), `brand`, `description`, `condition` (`'Mới' | 'LikeNew' | 'Cũ'`), `warrantyPeriod`, `ratingsAverage`, `ratingsCount`, `discountDMember`, `tradeInBonus`, `slug` (unique), `variants[]` (`{ variantImage, color?, ram?, rom?, attributes, price, salePrice, importPrice, sku (unique) }`), `specs[]` (`{ label, value }`), `isActive`.
  - Virtuals & Hooks: `imageUrl`, `priceRange`, `inventories` (ref `Inventory` qua `product`); pre-save tạo `slug`.
- **`flashsales` (`FlashSale.model.js`):**
  - Fields: `name`, `startDate`, `endDate`, `timeSlots[]` (Number giờ trong ngày), `duration` (phút, default 60), `products[]` (`{ product, flashSalePrice, flashSaleStock, soldCount, userLimit }`), `isActive`.

### 2.3. Nhóm Fulfillment (`branches`, `inventories`, `stockreceipts`)
- **`branches` (`Branch.model.js`):**
  - Fields: `name`, `address`, `phone`, `managerName`, `isActive`, `ghnDistrictId`, `ghnWardCode`, `ghnFromName`, `ghnFromPhone`, `location` (GeoJSON Point, `2dsphere` index).
- **`inventories` (`Inventory.model.js`):**
  - Fields: `product` (ref `Product`, index), `sku` (String, index), `branch` (ref `Branch`, index), `stock` (min 0), `lowStockThreshold` (default 5).
  - Indexes: Compound unique `{ sku: 1, branch: 1 }`. *(Lưu ý code hiện tại dùng bản ghi `sku: 'GLOBAL_CONFIG_DUMMY'` lưu ngưỡng cảnh báo toàn cục — nên tách config riêng khi chuẩn hóa).*
- **`stockreceipts` (`StockReceipt.model.js`):**
  - Fields: `receiptNumber` (unique `SR-YYYY-NNN` tự sinh ở pre-validate), `product`, `variantIndex`, `branch`, `quantity` (min 1), `notes`, `createdBy` (ref `Account`), `receiptDate`, `status` (`'pending' | 'completed' | 'cancelled'`).

### 2.4. Nhóm Sales (`carts`, `orders`, `vouchers`)
- **`carts` (`Cart.model.js` / `cart.schema.ts`):**
  - Fields: `user` (unique, ref `Account`), `items[]` (`{ product, variantId, quantity, selectedColor, selectedStorage, selectedAttributes, price }`), `totalPrice`, `appliedVoucher` (uppercase), `discountAmount`, `finalPrice`. Pre-save tự tính lại tổng tiền.
- **`orders` (`Order.model.js` / `order.schema.ts`):**
  - Fields: `user` (ref `Account`), `branch` (ref `Branch`), `orderItems[]` (`{ imei[], serialNumbers[], name, qty, image, price, importPrice, product, variantId, selectedColor, selectedStorage, selectedAttributes, sku }`), `deliveryBranch`, `shippingAddress` (`fullName, phone, province, district, ward, streetAddress`), `paymentMethod` (`'COD' | 'MOMO' | 'VNPAY' | 'Trả góp 0%'`), `paymentResult`, `itemsPrice`, `discountDMember`, `tradeInBonus`, `appliedVoucher`, `discountVoucher`, `shippingPrice`, `totalPrice`, `isPaid`, `paidAt`, `isDelivered`, `deliveredAt`, `orderStatus` (`'Chờ xác nhận' | 'Chờ lấy hàng' | 'Đang giao' | 'Đã giao' | 'Đã hủy' | 'Trả hàng/Hoàn tiền'`), `returnReason`, `returnImages[]`, `returnVideos[]`, `returnCode`, `returnStatus`, `isReceived`, `receivedAt`, `ghnOrderCode`, `ghnOrderId`, `ghnExpectedDeliveryTime`.
  - Indexes: `{ user: 1, createdAt: -1 }`, `{ orderStatus: 1, deliveredAt: -1 }`, `{ branch: 1, createdAt: -1 }`, `{ 'shippingAddress.phone': 1 }`.
- **`vouchers` (`Voucher.model.js`):**
  - Fields: `code` (unique, uppercase), `description`, `discountType` (`'fixed' | 'percentage' | 'hssv_tiered'`), `discountValue`, `maxDiscount`, `minOrderAmount`, `isHSSVOnly`, `hssvTiers[]`, `startDate`, `expiryDate`, `usageLimit`, `usedCount`, `maxUsagePerUser`, `isActive`.
  - Index: `{ code: 1, isActive: 1, startDate: 1, expiryDate: 1 }`. *(Bổ sung collection phụ trợ `voucherusages` tại NestJS `voucher-usage.schema.ts` với unique index `{ code: 1, userId: 1 }` để khóa nguyên tử `maxUsagePerUser`)*.

### 2.5. Nhóm CMS (`banners`, `blogs`, `contacts`, `reviews`)
- **`banners` (`Banner.model.js`):** `title`, `imageUrl`, `link`, `position` (`'carousel' | 'right' | 'horizontal' | 'grid' | 'customer_gallery' | 'partner_logos'`), `isActive`, `order`.
- **`blogs` (`Blog.model.js`):** `title`, `slug` (unique, index), `content`, `summary` (maxLength 300), `author` (ref `Account`), `category`, `featuredImage`, `relatedProducts[]`, `status` (`'Lưu nháp' | 'Đã xuất bản'`), `views`, `tags[]`, `metaTitle`, `metaDescription`, `isActive`.
- **`contacts` (`contact.model.js`):** `fullName`, `email`, `phone` (index), `subject`, `message`, `status` (`'Chưa xử lý' | 'Đang xử lý' | 'Đã xử lý' | 'Đã hủy'`), `notes`, `processedBy`, `user`. Index `{ status: 1, createdAt: -1 }`.
- **`reviews` (`Review.model.js`):** `product` (index), `user`, `order` (index), `parentId` (self ref), `rating` (1–5), `content`, `images[]`, `video`, `isApproved`. Partial unique index `{ order: 1, product: 1, user: 1, parentId: 1 }` (`parentId: null`); post-save/findOneAnd hooks cập nhật `Product.ratingsCount` & `ratingsAverage`.
- **`homesections` (`home-section.schema.ts`):** `title`, `subtitle`, `category` (ref `Category`), `brandFilter[]`, `themeColor`, `limit`, `order`, `isActive`. Index `{ order: 1, isActive: 1 }`.

### 2.6. Nhóm Settings (`storesettings`)
- **`storesettings` (`store-setting.schema.ts`):** Singleton (`key: 'default'`, unique); `storeName`, `tagline`, `logoUrl`, `faviconUrl`, `primaryColor`, `hotline`, `supportEmail`, `seoTitle`, `seoDescription`, `freeShippingThreshold`, `defaultShippingFee`, `multiBranchEnabled`, `defaultBranchId` (ref `Branch`), `enableTradeIn`, `enableStudentVerification`, `enableFlashSale`, `enableChatbot`.
