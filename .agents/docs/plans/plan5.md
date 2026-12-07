# Plan 5: Khởi Tạo `fe_didongviet_admin` (React + Vite + `shadcn/ui`), Auth SPA & 7 Modules Admin Cơ Bản

> Status: Done | Created: 2026-12-06 | Target Model: Gemini 4 Hydrogen (Medium) | Depends on: Plan 1, Plan 2

## 1. Overview & Affected Files

- **Mục tiêu:** Khởi tạo ứng dụng Admin độc lập `fe_didongviet_admin/` bằng React 19 + Vite + TypeScript + Tailwind CSS v4 + `shadcn/ui` (`radix-nova`) + TanStack Query + React Router + `react-hook-form` + Zod; copy và chuyển đổi phần Layout, Auth, UI primitives và **7 module Admin cơ bản** (`accounts`, `categories`, `branches`, `vouchers`, `blogs`, `contacts`, `student-verifications`) từ `fe_didongviet_nextjs/` sang chuẩn `create-react-feature`.
- **Out of scope:** 7 module phức tạp (`dashboard`, `analytics`, `products`, `inventory`, `orders`, `flashsales`, `banners` — thuộc Plan 6). Chưa xóa code `/admin` trong `fe_didongviet_nextjs/` ở Plan này (chỉ đọc tham chiếu).
- **Assumptions:** Dùng `pnpm` (`pnpm-lock.yaml`), Vite port `5173`, cấu hình `server.proxy['/api']` tới `http://localhost:5000` khi dev để tránh lỗi cross-origin cookie; chạy theo API `/api/v1/*` chuẩn NestJS (hoặc Express tương thích trừ Google/refresh).
- **Affected Files (Track sở hữu độc quyền `fe_didongviet_admin/`):**

| Path | Action | Lý do |
| :--- | :--- | :--- |
| `fe_didongviet_admin/package.json`, `vite.config.ts`, `tsconfig.json`, `components.json`, `.eslintrc.cjs`, `.env.example`, `index.html` | add | Khung Vite + React 19 + TS strict (`no-explicit-any: error`) + Tailwind v4 + proxy `/api` |
| `fe_didongviet_admin/src/styles/globals.css` | add | Copy & chuẩn hóa semantic tokens từ `fe_didongviet_nextjs/src/app/globals.css` (`--color-didongviet-red`, `--primary`) |
| `fe_didongviet_admin/src/components/ui/*` | add | Copy 18 component `shadcn/ui` từ `fe_didongviet_nextjs/src/components/ui/` + thêm `sonner`, `alert-dialog`, `select`, `badge`, `tabs` nếu thiếu |
| `fe_didongviet_admin/src/lib/http-client.ts`, `utils.ts`, `vn-date.ts`, `error-handler.ts`, `query-client.ts` | add | Fetch/Axios wrapper gắn memory `accessToken` + auto-refresh queue, `resolveImageUrl`, bóc lỗi `unknown` |
| `fe_didongviet_admin/src/types/*` | add | Copy & bổ sung strict interfaces từ `fe_didongviet_nextjs/src/types/*.d.ts` (bỏ hoàn toàn `any`) |
| `fe_didongviet_admin/src/features/auth/**` & `src/app/router.tsx` | add | Trang Login Admin, Zustand/Context memory token, `ProtectedAdminRoute` (`admin` vs `staff`), Router cho 14 trang |
| `fe_didongviet_admin/src/components/layout/**` | add | Refactor `AdminLayout`, `AdminHeader`, `AdminSidebar` (< 250 dòng, sửa lệch key `openGroups`, bỏ `react-icons`) |
| `fe_didongviet_admin/src/features/accounts/**`, `categories/**`, `branches/**`, `vouchers/**`, `blogs/**`, `contacts/**`, `student-verifications/**` | add | Chuyển đổi 7 module từ Server Actions sang `*.service.ts` + TanStack Query hooks + `react-hook-form`/Zod + tách file `< 300` dòng |
| `.agents/docs/CODEBASE_ATLAS.md`, `CHANGELOG.md` | edit | Cập nhật map `fe_didongviet_admin` ở Bước 3 `/act` |

## 2. Technical Approach

1. **Copy & Adapt An Toàn (Không sửa `fe_didongviet_nextjs/`):**
   - Khởi tạo Vite TS app tại `fe_didongviet_admin/`, copy `src/components/ui/*`, `src/types/*`, `src/app/globals.css`, `src/components/layout/admin/*` và 7 thư mục trong `src/features/admin/components/` sang `fe_didongviet_admin/src/features/<module>/`.
   - Thay `next/link` $\rightarrow$ `react-router-dom` `<Link to=...>`; thay `usePathname`/`useRouter` $\rightarrow$ `useLocation`/`useNavigate`; thay `next/image` $\rightarrow$ `<img>` dùng `resolveImageUrl(url, import.meta.env.VITE_API_URL)`.
2. **Auth SPA & Auto-Refresh Token:**
   - Memory store giữ `accessToken` + `userProfile`; `refreshToken` nằm trong HttpOnly Cookie do BE cấp (dev chạy qua Vite proxy `/api` nên cùng origin `localhost:5173`).
   - `http-client.ts` dùng single-flight refresh lock (khi gặp `401`, chỉ gọi `POST /api/v1/auth/refresh` 1 lần cho các request song song rồi replay request ban đầu; nếu fail $\rightarrow$ redirect `/login`).
   - `ProtectedAdminRoute`: kiểm tra `user.role === 'admin' || user.role === 'staff'`; các route `isAdminOnly` (như `accounts`, `categories`, `branches`, `vouchers`, `analytics`, `products`, `flashsales`, `banners`) chặn `staff` bằng màn hình `AccessDenied`.
3. **Chuẩn hóa UI, Form & File Size:**
   - Thay `window.alert`/`confirm` trong `CreateBlogModal.tsx` (362 dòng), `EditBlogModal.tsx` (369 dòng) bằng `react-hook-form` + `zod` + Toast/AlertDialog; tách phần form fields thành `BlogFormFieldsComponent.tsx` để mỗi modal `< 220` dòng.
   - Tách `EditVoucherModal.tsx` (304 dòng) + `CreateVoucherModal.tsx` (271 dòng) dùng chung `VoucherFormFieldsComponent.tsx` + Zod schema (loại bỏ `parseFloat` ở `useVoucher.ts:136-217`, dùng `z.coerce.number().int().nonnegative()` cho VNĐ).
   - Sửa `AdminSidebar.tsx` (341 dòng): tách `sidebar-menu.config.ts`, sửa key `openGroups` (`'Tổng quan'` $\rightarrow$ `'Báo cáo & Thống kê'`, `'Chiến dịch & Marketing'` $\rightarrow$ `'Chiến dịch Marketing'`, `'Nội dung & Khách hàng'` $\rightarrow$ `'Tin tức & CSKH'`), thay `MdHeadset` & `PiStudent` (`react-icons`) bằng `Headset` & `GraduationCap` (`lucide-react`).

## 3. Implementation Tasks (Checklist)

- [x] T1: `fe_didongviet_admin/package.json`, `vite.config.ts`, `tsconfig.json`, `components.json`, `.eslintrc.cjs`, `.env.example`, `index.html`, `src/styles/globals.css` - Tạo Vite 8 React TS app (`vite@^8.4`, `@vitejs/plugin-react@^6.3`, `@tailwindcss/vite@^4.3`, `tailwindcss@^4.3`, `react@^19.3`, `react-dom@^19.3`, `@tanstack/react-query@^5.108`, `react-router-dom@^7.18`, `react-hook-form@^7.93`, `zod@^4.6`, `@hookform/resolvers@^7.0`, `lucide-react@^1.88`, `sonner`, `radix-ui@^1.8`, `clsx`, `tailwind-merge`, `class-variance-authority`, `vitest`, `@testing-library/react`, `typescript@^5`), cấu hình alias `@/*`, proxy `/api`, ESLint cấm `any`, copy theme `globals.css`, cài đặt bằng `pnpm install` - Tiêu chí: `pnpm typecheck && pnpm build` pass - Depends on: none
- [x] T2: `fe_didongviet_admin/src/components/ui/*` & `src/types/*` - Copy 18 component `shadcn/ui` từ `fe_didongviet_nextjs/src/components/ui/`, bổ sung `alert-dialog.tsx`, `select.tsx`, `badge.tsx`, `tabs.tsx` qua `pnpm dlx shadcn@latest add`; copy `src/types/*.d.ts` thành `src/types/*.types.ts` và bỏ hết `any` - Tiêu chí: `pnpm typecheck` pass - Depends on: T1
- [x] T3: `fe_didongviet_admin/src/lib/http-client.ts`, `utils.ts`, `vn-date.ts`, `error-handler.ts`, `query-client.ts` - **[Spec-locked Test]** Viết `http-client.spec.ts` kiểm chứng: tự gắn `Authorization: Bearer`, single-flight refresh khi nhận `401` (2 request song song chỉ gọi `/auth/refresh` 1 lần), `extractErrorMessage(err: unknown)` an toàn không dùng `any`, `vn-date.ts` format/parse ngày theo `Asia/Ho_Chi_Minh` - Depends on: T2
- [x] T4: `fe_didongviet_admin/src/features/auth/**`, `src/components/layout/**`, `src/app/router.tsx`, `src/main.tsx` - Xây dựng Login Admin + `useAdminAuthStore` + `ProtectedAdminRoute` (cả role `admin` & `staff`, chặn `user`), chuyển `AdminLayout`, `AdminHeader`, `AdminLoading`, `AccessDenied`, tách `AdminSidebar` + `sidebar-menu.config.ts` (< 250 dòng, bỏ `react-icons`, sửa key `openGroups`), đăng ký placeholder routes cho 14 màn hình - Tiêu chí: test `ProtectedAdminRoute` + `pnpm typecheck` pass - Depends on: T3
- [x] T5: `fe_didongviet_admin/src/features/accounts/**` & `categories/**` & `branches/**` - Tạo `*.service.ts`, `*.types.ts`, `*.schema.ts` (Zod), `hooks/use*.ts` (TanStack Query `useQuery`/`useMutation`), `components/*`, `modals/*`, `*Page.tsx` từ bản copy Next.js; bỏ 100% `any` & Server Actions - Tiêu chí: mỗi file `< 250` dòng, `pnpm typecheck` pass - Depends on: T4
- [x] T6: `fe_didongviet_admin/src/features/vouchers/**` - Migrate `Voucher`, gộp logic dùng chung `VoucherFormFieldsComponent.tsx` cho Create/Edit (< 250 dòng/file), validate bằng `react-hook-form` + `zod` (bỏ `FormData` + `parseFloat` trong `useVoucher.ts:136-217`), thay confirm xóa bằng `DeleteVoucherModal` (`AlertDialog`) - Tiêu chí: unit test Zod schema `voucher.schema.spec.ts` pass - Depends on: T4
- [x] T7: `fe_didongviet_admin/src/features/blogs/**`, `contacts/**`, `student-verifications/**` - Migrate 3 module CMS/HSSV sang TanStack Query; tách `BlogFormFieldsComponent.tsx` khỏi `CreateBlogModal` (362 dòng) & `EditBlogModal` (369 dòng); thay `window.alert` (`CreateBlogModal:104`, `EditBlogModal:107`) bằng Zod validation + Toast; thay `FaImage/FaVideo/FaYoutube` (`react-icons`) bằng `lucide-react` - Tiêu chí: mỗi file `< 250` dòng, `pnpm lint && pnpm typecheck && pnpm test && pnpm build` pass - Depends on: T4
- [x] T8: Verify tổng thể Plan 5 - Chạy `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build` tại `fe_didongviet_admin/`; kiểm tra 0 `any`, 0 `window.alert/confirm`, 0 `react-icons`, 0 file > 300 dòng; đồng bộ `.agents/docs/CODEBASE_ATLAS.md` & `CHANGELOG.md` - Depends on: T5, T6, T7

## 4. Verification & Testing

- Lệnh kiểm chứng trong `fe_didongviet_admin/`:
  - `pnpm lint`
  - `pnpm typecheck`
  - `pnpm test`
  - `pnpm build`
- `[Spec-locked Test]` trọng yếu:
  - `http-client` chỉ phát đúng 1 request `/api/v1/auth/refresh` khi nhiều request nhận `401` đồng thời.
  - `ProtectedAdminRoute` chặn role `'user'` và chặn role `'staff'` ở route `isAdminOnly`.
  - `voucher.schema` từ chối giá trị âm, từ chối `expiryDate <= startDate`.

## 5. Risks & Rollback

- **Rủi ro:** Cookie `refreshToken` giữa Vite (`:5173`) và Backend (`:5000`) nếu gọi thẳng `http://localhost:5000` không qua proxy sẽ vướng SameSite/CORS trên một số trình duyệt. *Giảm thiểu:* Dev luôn gọi `/api/v1` qua Vite proxy; production deploy cùng root domain (ví dụ `admin.domain.vn` + `api.domain.vn`, `sameSite: 'lax'`).
- **Rollback:** Thư mục mới độc lập `fe_didongviet_admin/`, không làm thay đổi `fe_didongviet_nextjs/src/app/admin`.

## Changelog

- 2026-12-06: Khởi tạo `plan5.md` chi tiết cho `Gemini 4 Hydrogen (Medium)`; cập nhật `pnpm` & stack Vite 8 / React 19.3 / Zod 4 / TanStack Query 5.

## Execution Log

- **2026-12-06:** Hoàn tất T1–T8. Khởi tạo `fe_didongviet_admin/` (Vite 8.4 + React 19.3 + TypeScript strict + Tailwind v4 + shadcn/ui + TanStack Query + React Router 7 + Zod 4), Auth SPA (`http-client.ts` single-flight refresh + `bootstrapSession()` dedup), Layout/Sidebar (`openGroups` đồng bộ, bỏ `react-icons`), và 7 module Admin cơ bản (`accounts`, `categories`, `branches`, `vouchers`, `blogs`, `contacts`, `student-verifications`).
- **2026-12-06 (Review Fixes R1–R5):** Hoàn tất xử lý review R1–R5 (đồng bộ Accounts filter `all/active/deleted` & `VN_PHONE_REGEX`, chuẩn hóa ngày Voucher `Asia/Ho_Chi_Minh`, chống unhandled rejection ở 9 modals, tách `VoucherHssvTiersField.tsx` 78 dòng, đồng bộ docs). Independent Review Gate `APPROVED`.
- **Verification:** `pnpm lint` (0 warnings), `pnpm typecheck` (pass), `pnpm test` (4 files, 15/15 tests pass), `pnpm build` (pass).
