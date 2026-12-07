# Review 5: Khởi tạo `fe_didongviet_admin`, Auth SPA & 7 Modules Admin Cơ Bản

> Plan: .agents/docs/plans/plan5.md | Reviewed: 2026-12-06 | Base: 85063d8 (nhánh `dev`) | Verdict: Request changes

## 1. Tóm tắt
- `fe_didongviet_admin` đã được khởi tạo độc lập với Vite 8, React 19, TypeScript strict, Tailwind CSS v4, shadcn/ui (`radix-nova`), TanStack Query, React Router 7 và Zod 4; toàn bộ `lint`, `typecheck`, `test` (14/14) và `build` đều pass, không có `any`, `console.log`, `TODO`, `parseFloat` hay `window.alert`/`confirm`.
- Hạ tầng Auth SPA (`http-client.ts`, `auth.store.ts`, `ProtectedAdminRoute.tsx`) xử lý tốt single-flight refresh token, dedup `bootstrapSession()` dưới `StrictMode` và phân quyền `admin`/`staff`/`user`.
- Tuy nhiên còn **4 vấn đề Major** cần xử lý trước khi Approve: lệch contract filter `unverified` giữa FE Accounts và BE NestJS (`400 Bad Request`), gửi chuỗi ngày thiếu múi giờ `+07:00` ở module Vouchers, nguy cơ Unhandled Promise Rejection trong 8 modal dùng `mutateAsync`, và lệch đồng bộ tài liệu (`CODEBASE_ATLAS.md`, `SRS_SDD.md`).

## 2. Đối chiếu với Plan

| Task | Trạng thái | Ghi chú |
| :--- | :--- | :--- |
| T1 | Đạt | Khởi tạo Vite 8 + React 19 + TS strict + ESLint cấm `any` + Tailwind v4 + proxy `/api` + `globals.css`. |
| T2 | Đạt | Đã có 18+4 component `shadcn/ui` tại `src/components/ui/*` và strict types tại `src/types/*.types.ts` (0 `any`). |
| T3 | Đạt | `http-client.ts`, `error-handler.ts`, `vn-date.ts`, `query-client.ts`, `utils.ts` + `http-client.spec.ts` (5 tests pass). |
| T4 | Đạt | `LoginPage`, `useAdminAuthStore` (`bootstrapSession` dedup), `ProtectedAdminRoute` + `AdminSidebar` (`sidebar-menu.config.ts`, sửa `openGroups`, bỏ `react-icons`) + 14 routes. |
| T5 | Đạt (có finding) | `accounts`, `categories`, `branches` chuyển sang `*.service.ts` + TanStack Query + Zod; vướng lệch contract `unverified` (R1) và `mutateAsync` (R3). |
| T6 | Đạt (có finding) | `vouchers` tách `VoucherFormFieldsComponent.tsx` (272 dòng, `< 300`), bỏ `parseFloat`, `voucher.schema.spec.ts` (4 tests pass); nhưng chưa dùng helper VN timezone khi submit (R2) và `mutateAsync` thiếu `try/catch` (R3). |
| T7 | Đạt | `blogs`, `contacts`, `student-verifications` bỏ `window.alert`, bỏ `react-icons`, tách `BlogFormFieldsComponent.tsx`, mỗi file `< 250` dòng. |
| T8 | Thiếu một phần | Các lệnh verify pass và 0 pattern cấm; tuy nhiên `CODEBASE_ATLAS.md` có 2 dòng sai thực tế và `SRS_SDD.md`/`srs_sdd_fe_admin.md` chưa cập nhật hoàn chỉnh (R4). |

- **File ngoài phạm vi / Deviations:** Không có scope creep sang `fe_didongviet_nextjs/` hoặc `be_*`. Các file bổ sung hợp lệ trong `fe_didongviet_admin/`: `pnpm-workspace.yaml`, `vitest.config.ts`, `src/test/setup.ts`, `src/hooks/use-mobile.ts`. Hai file `src/components/ui/sidebar.tsx` (702 dòng) và `dropdown-menu.tsx` (281 dòng) là UI primitives copy/cài từ `shadcn/ui`.

## 3. Phát hiện

| ID | Mức độ | Vị trí (`path:line`) | Vấn đề | Hướng xử lý |
| :--- | :--- | :--- | :--- | :--- |
| R1 | Major | [AccountFilters.tsx:17](file:///root/Website_Didongviet/fe_didongviet_admin/src/features/accounts/components/AccountFilters.tsx#L17), [accounts.types.ts:3](file:///root/Website_Didongviet/fe_didongviet_admin/src/features/accounts/accounts.types.ts#L3) vs [admin-account.dto.ts:21](file:///root/Website_Didongviet/be_didongviet_nestjs/src/modules/auth-user/account/dto/admin-account.dto.ts#L21) | Tab "Chưa xác thực" gửi `status=unverified` lên `GET /api/v1/accounts/admin/get-all-users`, trong khi NestJS `AdminGetUsersQueryDto` chỉ cho phép `@IsEnum(['all', 'active', 'deleted'])` (ExpressJS cũng không có filter `unverified`). Bấm tab này sẽ bị HTTP 400 Bad Request. | Bỏ tab `unverified` khỏi `AccountFilters.tsx` & `AccountFilterStatus` để khớp BE, hoặc bổ sung hỗ trợ `unverified` (`isVerified: false`) tại NestJS `AdminGetUsersQueryDto` và `AccountRepository.findAllForAdmin`. |
| R2 | Major | [useVoucher.ts:29-30](file:///root/Website_Didongviet/fe_didongviet_admin/src/features/vouchers/hooks/useVoucher.ts#L29-L30), [useVoucher.ts:98](file:///root/Website_Didongviet/fe_didongviet_admin/src/features/vouchers/hooks/useVoucher.ts#L98) | `toVoucherPayload` gửi thẳng chuỗi `"YYYY-MM-DD"` từ `<input type="date">` lên BE thay vì chuẩn hóa theo `Asia/Ho_Chi_Minh` bằng `parseVnDateStartOfDay` / `parseVnDateEndOfDay` đã tạo ở [vn-date.ts:52-58](file:///root/Website_Didongviet/fe_didongviet_admin/src/lib/vn-date.ts#L52-L58). MongoDB `new Date("YYYY-MM-DD")` sẽ hiểu `expiryDate` là `00:00:00.000Z` (07:00 sáng giờ VN), làm voucher hết hạn sớm 17 tiếng và tab filter `expired`/`active` sai trong ngày cuối. | Chuẩn hóa `startDate: parseVnDateStartOfDay(values.startDate).toISOString()` và `expiryDate: parseVnDateEndOfDay(values.expiryDate).toISOString()` trong `toVoucherPayload` (và bổ sung unit test cho `toVoucherPayload`). |
| R3 | Major | [CreateVoucherModal.tsx:51-54](file:///root/Website_Didongviet/fe_didongviet_admin/src/features/vouchers/modals/CreateVoucherModal.tsx#L51-L54), [EditVoucherModal.tsx:77-79](file:///root/Website_Didongviet/fe_didongviet_admin/src/features/vouchers/modals/EditVoucherModal.tsx#L77-L79), [CreateUserModal.tsx:51-53](file:///root/Website_Didongviet/fe_didongviet_admin/src/features/accounts/modals/CreateUserModal.tsx#L51-L53), [EditUserModal.tsx:88-90](file:///root/Website_Didongviet/fe_didongviet_admin/src/features/accounts/modals/EditUserModal.tsx#L88-L90), [CreateBranchModal.tsx:51-59](file:///root/Website_Didongviet/fe_didongviet_admin/src/features/branches/modals/CreateBranchModal.tsx#L51-L59), [EditBranchModal.tsx:64-72](file:///root/Website_Didongviet/fe_didongviet_admin/src/features/branches/modals/EditBranchModal.tsx#L64-L72), [CreateCategoryModal.tsx:55-72](file:///root/Website_Didongviet/fe_didongviet_admin/src/features/categories/modals/CreateCategoryModal.tsx#L55-L72), [EditCategoryModal.tsx:69-86](file:///root/Website_Didongviet/fe_didongviet_admin/src/features/categories/modals/EditCategoryModal.tsx#L69-L86) | Cả 8 modal đều truyền `mutateAsync` vào `onSubmit` và gọi `await onSubmit(...)` trong `handleSubmit` mà không bọc `try/catch`. Khi API trả lỗi (400/409/500), `useMutation.onError` đã hiện toast nhưng Promise từ `mutateAsync` vẫn reject ra ngoài `handleSubmit`, gây `Uncaught (in promise) HttpError` trong console. | Bọc `try { await onSubmit(...); ... } catch { /* toast đã xử lý ở onError */ }` trong `handleFormSubmit` của các modal dùng `mutateAsync`, hoặc chuyển sang dùng `mutate(..., { onSuccess })` tương tự `CreateBlogModal`. |
| R4 | Major | [CODEBASE_ATLAS.md:49](file:///root/Website_Didongviet/.agents/docs/CODEBASE_ATLAS.md#L49), [CODEBASE_ATLAS.md:57](file:///root/Website_Didongviet/.agents/docs/CODEBASE_ATLAS.md#L57), [SRS_SDD.md:27](file:///root/Website_Didongviet/.agents/docs/SRS_SDD.md#L27), [srs_sdd_fe_admin.md:3](file:///root/Website_Didongviet/.agents/docs/srs_sdd/srs_sdd_fe_admin.md#L3) | Tài liệu chưa khớp hiện trạng code: (1) `CODEBASE_ATLAS.md:49` ghi route `/` trỏ `DashboardPage.tsx` (`features/dashboard/`), thực tế mới là `PlaceholderPage` và chưa có thư mục `features/dashboard/`; (2) `CODEBASE_ATLAS.md:57` ghi `http-client.ts` dùng `Axios interceptors`, thực tế dùng `fetch` API; (3) `SRS_SDD.md:27` vẫn ghi `fe_didongviet_admin/.env.example — Planned` và `srs_sdd_fe_admin.md:3` chưa phản ánh 7 module đã tách xong ở Plan 5. | Cập nhật lại 2 dòng trong `CODEBASE_ATLAS.md` đúng thực tế (`PlaceholderPage` cho `/` và `fetch` API cho `http-client.ts`), cập nhật `SRS_SDD.md:27` và `srs_sdd_fe_admin.md` theo tiến độ Plan 5. |
| R5 | Minor | [VoucherFormFieldsComponent.tsx](file:///root/Website_Didongviet/fe_didongviet_admin/src/features/vouchers/components/VoucherFormFieldsComponent.tsx), [accounts.schema.ts:19-23](file:///root/Website_Didongviet/fe_didongviet_admin/src/features/accounts/accounts.schema.ts#L19-L23), [CreateUserModal.tsx:125-128](file:///root/Website_Didongviet/fe_didongviet_admin/src/features/accounts/modals/CreateUserModal.tsx#L125-L128), [BlogTable.tsx:88](file:///root/Website_Didongviet/fe_didongviet_admin/src/features/blogs/components/BlogTable.tsx#L88) | (1) `VoucherFormFieldsComponent.tsx` dài 272 dòng (đạt `< 300` của `project.json` và T8, nhưng vượt nhẹ mốc `< 250` của T6); (2) `createAccountSchema`/`editAccountSchema` chỉ kiểm tra SĐT `min(9).max(15)` thay vì regex SĐT VN của NestJS (`^(0\|\+84)(3\|5\|7\|8\|9)[0-9]{8}$`), và `CreateUserModal` vẫn ghi chú "tự động tạo mã OTP... gửi về Gmail" dù NestJS set `isVerified: true` ngay; (3) `BlogTable.tsx:88` đặt `flex` trực tiếp lên thẻ `<td>`. | Cân nhắc tách `VoucherHssvTiersField.tsx` nếu cần `< 250` dòng; đồng bộ regex SĐT VN + câu chữ `CreateUserModal`; bọc `<div className="flex items-center gap-3">` bên trong `<td>` ở `BlogTable.tsx`. |

## 4. Kết quả Verification

| Lệnh (tại `fe_didongviet_admin/`) | Kết quả | Khớp với báo cáo Executor? |
| :--- | :--- | :--- |
| `pnpm lint` | Pass (0 errors, 0 warnings) | Khớp |
| `pnpm typecheck` | Pass (`tsc --noEmit` exit code 0) | Khớp |
| `pnpm test` | Pass (4 test files, 14/14 tests passed) | Khớp |
| `pnpm build` | Pass (`tsc --noEmit && vite build` exit code 0) | Khớp |
| Quét pattern cấm (`any`, `@ts-ignore`, `console.log`, `TODO`, `FIXME`, `parseFloat`, `window.alert/confirm`, `react-icons`) | 0 matches trong `fe_didongviet_admin/src` | Khớp |

## 5. Kiểm tra Tài liệu
- `CHANGELOG.md`: Đã cập nhật mục Plan 5 (khớp 14/14 tests, 7 modules).
- `SRS_SDD.md`: Đã thêm 1 dòng trong Document History (line 103), nhưng line 27 vẫn ghi `fe_didongviet_admin/.env.example — Planned`.
- `CODEBASE_ATLAS.md`: Đã thêm Section 3 (`fe_didongviet_admin`), nhưng còn lệch ở line 49 (`DashboardPage.tsx` chưa tồn tại) và line 57 (`Axios interceptors` thực tế là `fetch`).
- `DATABASE_DICTIONARY.md`: Không đổi schema ở Plan 5 (hợp lệ).
- `srs_sdd/srs_sdd_fe_admin.md`: Chưa cập nhật trạng thái đã hoàn thành Plan 5 (Auth SPA + 7 modules).

## 6. Open Questions
- Với R1 (tab `unverified` ở `AccountFilters.tsx`): Product/Admin có cần giữ tính năng lọc tài khoản chưa xác thực email không? Nếu cần, phải bổ sung `'unverified'` vào `AdminGetUsersQueryDto` và `AccountRepository.findAllForAdmin` ở `be_didongviet_nestjs` (Plan 2); nếu không, gỡ tab này ở FE.

## 7. Verdict & Bước tiếp theo
- **Verdict:** **Request changes** (do còn 4 findings Major: R1–R4).
- **Bước tiếp theo:** Chạy `/act` (hoặc `/fix`) xử lý R1–R4 (và R5 nếu muốn gọn luôn), verify lại `pnpm lint && pnpm typecheck && pnpm test && pnpm build`, sau đó chạy lại `/review plan5` để chốt Round 2.

---

## Round 2 - 2026-12-06

> Base: `6efc20b` (nhánh `dev`) | Verdict: **Approve**

### 1. Tóm tắt
- Commit `6efc20b` đã xử lý đầy đủ toàn bộ **R1–R5** từ Round 1 và không phát sinh hồi quy hay thay đổi ngoài phạm vi Plan 5.
- Toàn bộ 4 lệnh verify tại `fe_didongviet_admin/` (`pnpm lint`, `pnpm typecheck`, `pnpm test` — 4 files / 15 tests, `pnpm build`) đều pass với exit code `0`, 0 pattern cấm và 0 file feature/lib vượt 250 dòng.
- Tài liệu (`CODEBASE_ATLAS.md`, `SRS_SDD.md`, `srs_sdd/srs_sdd_fe_admin.md`, `CHANGELOG.md`) đã đồng bộ với hiện trạng mã nguồn Plan 5.

### 2. Kiểm tra khắc phục R1–R5

| ID (Round 1) | Trạng thái | Xác minh thực tế (`path:line`) |
| :--- | :--- | :--- |
| R1 (Major) | Đã khắc phục | [accounts.types.ts:3](file:///root/Website_Didongviet/fe_didongviet_admin/src/features/accounts/accounts.types.ts#L3) & [AccountFilters.tsx:14-18](file:///root/Website_Didongviet/fe_didongviet_admin/src/features/accounts/components/AccountFilters.tsx#L14-L18) chỉ còn `'all' \| 'active' \| 'deleted'`, khớp [admin-account.dto.ts:21-23](file:///root/Website_Didongviet/be_didongviet_nestjs/src/modules/auth-user/account/dto/admin-account.dto.ts#L21-L23). |
| R2 (Major) | Đã khắc phục | [voucher.schema.ts:103-123](file:///root/Website_Didongviet/fe_didongviet_admin/src/features/vouchers/voucher.schema.ts#L103-L123) dùng `parseVnDateStartOfDay` / `parseVnDateEndOfDay` ([vn-date.ts:52-58](file:///root/Website_Didongviet/fe_didongviet_admin/src/lib/vn-date.ts#L52-L58)); [useVoucher.ts:26,39](file:///root/Website_Didongviet/fe_didongviet_admin/src/features/vouchers/hooks/useVoucher.ts#L26) gọi `toVoucherPayload`; có unit test tại [voucher.schema.spec.ts:63-68](file:///root/Website_Didongviet/fe_didongviet_admin/src/features/vouchers/voucher.schema.spec.ts#L63-L68). |
| R3 (Major) | Đã khắc phục | Toàn bộ 9 điểm gọi `mutateAsync` ([CreateUserModal.tsx:51-57](file:///root/Website_Didongviet/fe_didongviet_admin/src/features/accounts/modals/CreateUserModal.tsx#L51-L57), [EditUserModal.tsx:88-94](file:///root/Website_Didongviet/fe_didongviet_admin/src/features/accounts/modals/EditUserModal.tsx#L88-L94), [CreateBranchModal.tsx:51-61](file:///root/Website_Didongviet/fe_didongviet_admin/src/features/branches/modals/CreateBranchModal.tsx#L51-L61), [EditBranchModal.tsx:64-74](file:///root/Website_Didongviet/fe_didongviet_admin/src/features/branches/modals/EditBranchModal.tsx#L64-L74), [CreateCategoryModal.tsx:59-74](file:///root/Website_Didongviet/fe_didongviet_admin/src/features/categories/modals/CreateCategoryModal.tsx#L59-L74), [EditCategoryModal.tsx:73-88](file:///root/Website_Didongviet/fe_didongviet_admin/src/features/categories/modals/EditCategoryModal.tsx#L73-L88), [CreateVoucherModal.tsx:51-59](file:///root/Website_Didongviet/fe_didongviet_admin/src/features/vouchers/modals/CreateVoucherModal.tsx#L51-L59), [EditVoucherModal.tsx:77-83](file:///root/Website_Didongviet/fe_didongviet_admin/src/features/vouchers/modals/EditVoucherModal.tsx#L77-L83), [DeleteVoucherModal.tsx:46](file:///root/Website_Didongviet/fe_didongviet_admin/src/features/vouchers/modals/DeleteVoucherModal.tsx#L46)) đều đã bọc `try/catch` hoặc `.catch(() => undefined)`. |
| R4 (Major) | Đã khắc phục | [CODEBASE_ATLAS.md:49,57](file:///root/Website_Didongviet/.agents/docs/CODEBASE_ATLAS.md#L49) sửa đúng `PlaceholderPage.tsx` và `fetch` API wrapper; [SRS_SDD.md:27,103](file:///root/Website_Didongviet/.agents/docs/SRS_SDD.md#L27) bỏ `Planned`; [srs_sdd_fe_admin.md:3](file:///root/Website_Didongviet/.agents/docs/srs_sdd/srs_sdd_fe_admin.md#L3) và [CHANGELOG.md:18-19](file:///root/Website_Didongviet/.agents/docs/CHANGELOG.md#L18-L19) cập nhật đầy đủ. |
| R5 (Minor) | Đã khắc phục | [VoucherFormFieldsComponent.tsx](file:///root/Website_Didongviet/fe_didongviet_admin/src/features/vouchers/components/VoucherFormFieldsComponent.tsx) còn 209 dòng sau khi tách [VoucherHssvTiersField.tsx](file:///root/Website_Didongviet/fe_didongviet_admin/src/features/vouchers/components/VoucherHssvTiersField.tsx) (78 dòng); [accounts.schema.ts:3,10,23](file:///root/Website_Didongviet/fe_didongviet_admin/src/features/accounts/accounts.schema.ts#L3) dùng `VN_PHONE_REGEX` khớp [update-profile.dto.ts:13](file:///root/Website_Didongviet/be_didongviet_nestjs/src/modules/auth-user/account/dto/update-profile.dto.ts#L13); [CreateUserModal.tsx:129-131](file:///root/Website_Didongviet/fe_didongviet_admin/src/features/accounts/modals/CreateUserModal.tsx#L129-L131) & [useAccounts.ts:52](file:///root/Website_Didongviet/fe_didongviet_admin/src/features/accounts/hooks/useAccounts.ts#L52) cập nhật thông báo; [BlogTable.tsx:88-89](file:///root/Website_Didongviet/fe_didongviet_admin/src/features/blogs/components/BlogTable.tsx#L88-L89) bọc `flex` trong `<div>` bên trong `<td>`. |

### 3. Phát hiện mới (Round 2)
- Không phát hiện Blocker, Major hay Minor mới.

### 4. Kết quả Verification (Round 2)

| Lệnh (tại `fe_didongviet_admin/`) | Kết quả | Khớp với báo cáo Executor? |
| :--- | :--- | :--- |
| `pnpm lint` | Pass (exit code `0`, `--max-warnings 0`) | Khớp |
| `pnpm typecheck` | Pass (`tsc --noEmit`, exit code `0`) | Khớp |
| `pnpm test` | Pass (4 test files: `ProtectedAdminRoute.spec.tsx` 4, `http-client.spec.ts` 5, `auth.store.spec.ts` 1, `voucher.schema.spec.ts` 5 — tổng 15/15 tests pass) | Khớp |
| `pnpm build` | Pass (`tsc --noEmit && vite build`, exit code `0`) | Khớp |
| Kiểm tra độ dài file & pattern cấm trong `fe_didongviet_admin/src` | 0 file feature/lib `> 250` dòng (chỉ `ui/dropdown-menu.tsx` 281 và `ui/sidebar.tsx` 702 của `shadcn/ui`); 0 match cho `any`, `@ts-ignore`, `@ts-expect-error`, `console.log`, `TODO`, `FIXME`, `parseFloat`, `window.alert`, `window.confirm`, `react-icons` | Khớp |

### 5. Verdict & Bước tiếp theo
- **Verdict:** **Approve** (0 Blocker, 0 Major, 0 Minor).
- **Bước tiếp theo:** Plan 5 đã đạt chuẩn để đóng; có thể tiếp tục sang `/plan` hoặc `/act` cho **Plan 6** (7 module Admin còn lại), hoặc commit/xử lý các thay đổi đang mở của `be_didongviet_nestjs` / `.agents/docs/` trong working tree nếu cần trước khi kéo/đẩy nhánh `dev`.
