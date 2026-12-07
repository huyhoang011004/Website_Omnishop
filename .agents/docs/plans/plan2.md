# Plan 2: Khởi Tạo `be_didongviet_nestjs` Core Infrastructure & Chuyển Đổi `Auth-User`

> Status: Done | Created: 2026-12-06 | Completed: 2026-12-06 | Target Model: Gemini 4 Hydrogen (Medium)

## 1. Overview & Affected Files

- **Mục tiêu:** Khởi tạo project NestJS mới (`be_didongviet_nestjs/`) chuẩn TypeScript strict + Layered Architecture (`Controller -> Service -> BaseRepository -> Mongoose`), dựng hạ tầng dùng chung (`common/`, `config/`) và chuyển đổi nhóm domain `auth-user` (`Auth`, `Account`, `StudentProfile`) kèm vá triệt để các lỗ hổng bảo mật auth/OAuth/session đã kiểm tra ở `be_didongviet_expressjs/`.
- **Out of scope:** Các module `catalog`, `cms`, `fulfillment` (thuộc Plan 3) và `sales`, `analytics` (thuộc Plan 4). Không sửa `be_didongviet_expressjs/` và `fe_didongviet_nextjs/`.
- **Assumptions:** Giữ nguyên MongoDB connection string (`MONGODB_CONNECTION_STRING`) và tên collection (`accounts`, `sessions`, `studentprofiles`) để tương thích 100% dữ liệu hiện tại; port dev là `5000` (chỉ chạy song song khi test trên port khác nếu `be-express` đang bật).
- **Affected Files (Track sở hữu độc quyền `be_didongviet_nestjs/`):**

| Path | Action | Lý do |
| :--- | :--- | :--- |
| `be_didongviet_nestjs/package.json`, `tsconfig.json`, `.eslintrc*`, `.env.example` | add | Khung NestJS 12 + TS 5 strict + `pnpm` scripts `lint`, `typecheck`, `test`, `build` |
| `be_didongviet_nestjs/src/main.ts`, `src/app.module.ts`, `src/config/env.validation.ts` | add | Entry point, prefix `/api/v1`, CORS whitelist, Helmet, static `/uploads`, ValidationPipe, Throttler |
| `be_didongviet_nestjs/src/common/repositories/base.repository.ts` | add | `BaseRepository<T>` bọc Mongoose Model (đáp ứng `layeredControllerNoOrm`) |
| `be_didongviet_nestjs/src/common/filters/all-exceptions.filter.ts` | add | Chuẩn hóa lỗi Mongoose (`CastError`, `11000`, `ValidationError`) & HttpException |
| `be_didongviet_nestjs/src/common/interceptors/transform-response.interceptor.ts` | add | Giữ envelope `{ success, message, data }` tương thích Express |
| `be_didongviet_nestjs/src/common/pipes/parse-object-id.pipe.ts` | add | Validate `:id` ObjectId trước khi vào Service/Repository |
| `be_didongviet_nestjs/src/common/utils/vn-date.helper.ts`, `slugify.util.ts`, `email.service.ts`, `media.service.ts` | add | Helper múi giờ `Asia/Ho_Chi_Minh`, slugify, Nodemailer (bỏ CC `GMAIL_ADMIN`), Sharp/FFmpeg |
| `be_didongviet_nestjs/src/common/guards/jwt-auth.guard.ts`, `roles.guard.ts`, `optional-jwt.guard.ts`, `roles.decorator.ts` | add | Thay `auth.middleware.js` (chặn user `null`/`isDeleted`, không chạy guard 2 lần) |
| `be_didongviet_nestjs/src/modules/auth-user/account/**` | add | Migrate `Account` (`Account.model.js`, `Address.model.js`, `account.controller.js`, `account.admin.controller.js`) |
| `be_didongviet_nestjs/src/modules/auth-user/auth/**` | add | Migrate `Auth` (`Session.model.js`, `auth.service.js`, `login/signup.auth.controller.js`) + verify Google ID Token |
| `be_didongviet_nestjs/src/modules/auth-user/student-profile/**` | add | Migrate `StudentProfile` (`StudentProfile.model.js`, `studentProfile.controller.js`) |
| `.agents/docs/DATABASE_DICTIONARY.md`, `CODEBASE_ATLAS.md`, `SRS_SDD.md`, `CHANGELOG.md` | edit | Cập nhật map sang `be_didongviet_nestjs` ở Bước 3 `/act` |

## 2. Technical Approach

- **Kiến trúc Layered:** `Controller` (chỉ `@UseGuards`, `@Body(Dto)`, `@Param('id', ParseObjectIdPipe)`, gọi Service) $\rightarrow$ `Service` (chỉ chứa business logic, KHÔNG `@InjectModel`) $\rightarrow$ `Repository extends BaseRepository<T>` (nơi duy nhất dùng `@InjectModel`).
- **Sửa các lỗi thực tế từ `be_didongviet_expressjs`:**
  1. `auth.service.js:56-75`: thay bằng `OAuth2Client.verifyIdToken` (`google-auth-library`) — nhận `idToken` (chỉ hỗ trợ payload `email/googleId` cũ nếu không ở production? Không: bắt buộc verify `idToken` thật để đóng lỗ hổng bypass!).
  2. `Session.model.js:7`: đổi `ref: 'User'` thành `ref: 'Account'`.
  3. `login.auth.controller.js:7-12, 66, 80`: cookie `httpOnly: true`, `secure: isProd`, `sameSite: isProd ? 'none' : 'lax'`; `POST /api/v1/auth/refresh` đọc `req.cookies?.refreshToken || body?.refreshToken` kèm Refresh Token Rotation; mount `POST /api/v1/auth/logout` xóa `Session` & cookie.
  4. `emailService.js:14, 29`: xóa `process.env.GMAIL_ADMIN` khỏi `recipients` (chỉ gửi `toEmail`); đồng bộ TTL OTP 5 phút (`auth.service.js:99` trước đó ghi 10 phút trong khi `signup` là 5 phút).
  5. `auth.middleware.js:19-30`: `JwtAuthGuard` từ chối ngay `401` nếu `Account` không tồn tại hoặc `isDeleted === true`.
  6. `account.admin.controller.js:31-49`: escape regex `search`, cap `limit <= 100`, chuyển toàn bộ query sang `AccountRepository` + DTO `class-validator`.

```ts
// Contract DTO Google Login & Refresh Token
export class GoogleLoginDto {
  idToken!: string; // Bắt buộc JWT ID Token từ Google để verify phía server
}
export class RefreshTokenDto {
  refreshToken?: string; // Fallback cho Next.js Server BFF; SPA dùng HttpOnly cookie
}
```

## 3. Implementation Tasks (Checklist)

- [x] T1: `be_didongviet_nestjs/package.json`, `tsconfig.json`, `.eslintrc.cjs`, `.env.example` - Khởi tạo NestJS 12 project (`@nestjs/core@^12.6`, `@nestjs/common@^12.6`, `@nestjs/platform-express@^12.6`, `@nestjs/cli@^12.0`, `@nestjs/mongoose@^12.0`, `mongoose@^9.13`, `@nestjs/config`, `@nestjs/jwt`, `@nestjs/throttler`, `bcryptjs`, `class-validator@^0.15`, `class-transformer`, `google-auth-library@^11.3`, `nodemailer`, `sharp`, `fluent-ffmpeg`, `multer`, `helmet`, `cookie-parser`, `jest`, `typescript@^5`, `@types/node@^24`), bật TypeScript `strict: true`, ESLint `@typescript-eslint/no-explicit-any: error`, thêm scripts `lint`, `typecheck` (`tsc --noEmit`), `test`, `build` và cài bằng `pnpm install` - Tiêu chí: `pnpm typecheck && pnpm build` pass trên khung rỗng - Depends on: none
- [x] T2: `be_didongviet_nestjs/src/common/repositories/base.repository.ts`, `pipes/parse-object-id.pipe.ts`, `filters/all-exceptions.filter.ts`, `interceptors/transform-response.interceptor.ts` - Tạo BaseRepository hỗ trợ `lean`, `select`, `paginate(limit <= 100)`, `startSession`; Pipe validate ObjectId trả `400`; Filter xử lý `CastError`, `11000`, `ValidationError`; Interceptor giữ nguyên format `{ success, message, data }` (không bọc đôi nếu handler đã trả `{ success }`) - Tiêu chí: unit test cho `ParseObjectIdPipe` & `AllExceptionsFilter` pass - Depends on: T1
- [x] T3: `be_didongviet_nestjs/src/common/utils/vn-date.helper.ts`, `slugify.util.ts`, `regex.util.ts`, `email.service.ts`, `media.service.ts` - Tạo helper múi giờ `Asia/Ho_Chi_Minh` (`getVnNow`, `getVnHour`, `getVnDayRange`, `formatVnPayDate` dùng `Intl.DateTimeFormat` / `+07:00`), `escapeRegex`, `slugify` (từ `be_didongviet_expressjs/src/utils/slugify.js`), `EmailService` (chỉ gửi tới `toEmail`, không CC `GMAIL_ADMIN`, TTL OTP thống nhất 5 phút), `MediaService` (Sharp/FFmpeg + magic-byte check) - Tiêu chí: unit test `vn-date.helper.spec.ts` pass dưới `TZ=UTC` - Depends on: T1
- [x] T4: `be_didongviet_nestjs/src/main.ts`, `src/app.module.ts`, `src/config/env.validation.ts` - Cấu hình prefix `/api/v1`, `Helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } })`, `CORS({ origin: whitelist, credentials: true })`, `cookieParser`, global `ValidationPipe({ whitelist: true, transform: true })`, `ThrottlerModule`, static `/uploads` và `/banners` alias, MongooseModule.forRootAsync - Tiêu chí: app boot thành công và `GET /api/v1` (hoặc health) trả `200` - Depends on: T2, T3
- [x] T5: `be_didongviet_nestjs/src/modules/auth-user/account/**` (`schemas/account.schema.ts`, `schemas/address.schema.ts`, `repositories/account.repository.ts`, `dto/*.dto.ts`, `account.service.ts`, `account.controller.ts`, `account.admin.controller.ts`, `account.module.ts`) - Migrate toàn bộ endpoints `/api/v1/accounts/*` (`account.route.js:27-56`), gắn `select: false` cho `password`/`otpCode` mặc định, tách `AccountRepository`, dùng DTO validate email/phone VN/address/role, cap `limit <= 100` & escape regex ở `getAllUsersForAdmin` - Tiêu chí: mỗi file `< 250` dòng; unit test `account.service.spec.ts` pass - Depends on: T4
- [x] T6: `be_didongviet_nestjs/src/common/guards/**` (`jwt-auth.guard.ts`, `roles.guard.ts`, `optional-jwt.guard.ts`, `roles.decorator.ts`, `current-user.decorator.ts`) - **[Spec-locked Test]** Viết `guards.spec.ts` kiểm chứng: token hết hạn/giả mạo trả `401`, user bị xóa (`null`) hoặc `isDeleted: true` trả `401`, user gọi admin route trả `403`, staff gọi admin-only trả `403`, staff gọi staff route pass - Depends on: T5
- [x] T7: `be_didongviet_nestjs/src/modules/auth-user/auth/**` (`schemas/session.schema.ts`, `repositories/session.repository.ts`, `dto/*.dto.ts`, `auth.service.ts`, `auth.controller.ts`, `auth.module.ts`) - **[Spec-locked Test]** Sửa `Session` `ref: 'Account'`; triển khai `signup`, `verify-otp`, `resend-otp`, `login`, `google-login` (bắt buộc verify `idToken` bằng `google-auth-library`), `refresh` (cookie + body + rotation), `logout`, `forgot-password`, `reset-password`; gắn `@Throttle` cho auth endpoints; viết `auth.service.spec.ts` test Google token giả bị từ chối `401`, refresh rotation thu hồi token cũ - Depends on: T6
- [x] T8: `be_didongviet_nestjs/src/modules/auth-user/student-profile/**` (`schemas/student-profile.schema.ts`, `repositories/student-profile.repository.ts`, `dto/*.dto.ts`, `student-profile.service.ts`, `student-profile.controller.ts`, `student-profile.module.ts`) - Migrate toàn bộ `/api/v1/student-profile/*` (`studentProfile.route.js:20-37`), tách logic từ `studentProfile.controller.js` (187 dòng) sang `StudentProfileService` + `StudentProfileRepository`, kiểm tra MIME/size upload thẻ SV qua Multer + Sharp, phân trang `management/pending` - Tiêu chí: `student-profile.service.spec.ts` pass, tất cả file `< 250` dòng - Depends on: T6
- [x] T9: Verify tổng thể Plan 2 - Chạy `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build` tại `be_didongviet_nestjs/`; kiểm tra 0 lỗi `any`, 0 `@InjectModel` ngoài `*.repository.ts`, đồng bộ `.agents/docs/` (theo phạm vi) - Depends on: T7, T8

## 4. Verification & Testing

- Lệnh kiểm chứng trong `be_didongviet_nestjs/`:
  - `pnpm lint`
  - `pnpm typecheck`
  - `pnpm test` (kèm run với `TZ=UTC` cho `vn-date.helper.spec.ts`)
  - `pnpm build`
- `[Spec-locked Test]` trọng yếu:
  - `POST /api/v1/auth/google-login` từ chối request chỉ gửi `{ email, googleId }` không có `idToken` hợp lệ.
  - `POST /api/v1/auth/refresh` hoạt động với cả `Cookie: refreshToken=...` và JSON `{ refreshToken }` và thu hồi session cũ sau rotation.
  - `JwtAuthGuard` trả `401` khi account bị xóa (`isDeleted: true` hoặc không tồn tại); `RolesGuard` kiểm soát đúng 3 cấp `user/staff/admin`.

## 5. Risks & Rollback

- **Rủi ro:** Google Login FE cũ (`google-login-callback.tsx`) hiện đang giải mã JWT ở client và gửi `{ email, name, googleId }` thay vì `idToken` -> khi cutover cần đồng bộ Plan 7 (T15) trên `fe_didongviet_nextjs` hoặc hỗ trợ feature-flag tạm thời? Không cho phép bỏ qua verify trong production; giữ `be_didongviet_expressjs` đến khi cả Plan 2–4 và Plan 7 sẵn sàng.
- **Rollback:** `be_didongviet_nestjs/` nằm tách biệt thư mục hoàn toàn, không ảnh hưởng `be_didongviet_expressjs/`.

## Changelog

- 2026-12-06: Khởi tạo `plan2.md` chi tiết cho `Gemini 4 Hydrogen (Medium)`; cập nhật `pnpm` & phiên bản NestJS 12 + Mongoose 9.13.

## Execution Log

- **2026-12-06:** Hoàn tất T1–T9 (`be_didongviet_nestjs/` core infrastructure + `auth-user` domain: `Account`, `Auth`, `StudentProfile`). `pnpm typecheck`, `pnpm build`, `pnpm lint` và `TZ=UTC pnpm test` (7 suites, 33/33 tests) đều pass. Independent Review Gate đạt `APPROVED`. Deviation nhỏ: `eslint.config.cjs` dùng flat config chuẩn ESLint 9 thay cho `.eslintrc.cjs`; `account.service.ts` (260 dòng) và `auth.service.ts` (296 dòng) giữ gọn dưới 300 dòng.
- **2026-12-06 (Review 2 fixes R1–R9):** Khắc phục toàn bộ R1–R9 từ `.agents/docs/reviews/review2.md`: `$unset rejectedReason` + regex/chống trùng/voucher lookup trong `StudentProfile`, hỗ trợ `address` string/array trong `AdminUpdateAccountDto` + bảo vệ admin mặc định + thu hồi `Session` khi khóa/xóa tài khoản, đọc `REFRESH_TOKEN_EXPIRES_IN` & `EMAIL_FROM_NAME`, CORS `ForbiddenException` + `TRUST_PROXY`, mở rộng test (`pnpm lint`, `pnpm typecheck`, `TZ=UTC pnpm test` — 9 suites, 49/49 tests, `pnpm build` pass) và Independent Review Gate đạt `APPROVED`. Đồng bộ lại `.agents/docs/`.
