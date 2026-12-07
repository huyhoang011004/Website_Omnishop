# Plan 7: Dọn Admin Khỏi `fe_didongviet_nextjs` & Nâng Cấp Hạ Tầng, Bảo Mật, Config

> Status: Done | Created: 2026-12-06 | Target Model: Gemini 4 Hydrogen (Medium) | Depends on: Plan 2, Plan 3, Plan 6

## 1. Overview & Affected Files

- **Mục tiêu:** Sau khi `fe_didongviet_admin` (Plan 6) hoạt động hoàn chỉnh, dọn sạch toàn bộ code/API/dependencies của Admin ra khỏi `fe_didongviet_nextjs/`, khắc phục các lỗi hạ tầng & bảo mật (`tsconfig.json:33`, `eslint.config.mjs:12`, `middleware.ts`/`proxy.ts`, `api/auth/logout`, `google-login-callback.tsx`, `api/banners/upload`), bổ sung `POST /api/revalidate` cho BE gọi, sửa các link 404 `/category/...` và thay `react-icons`. (`window.alert/confirm` trong `(shop)` chuyển sang Plan 8).
- **Out of scope:** Refactor các trang `(shop)` sang RSC/SEO & tách các file `(shop)` > 300 dòng (thuộc Plan 8).
- **Affected Files (Track sở hữu độc quyền `fe_didongviet_nextjs/`):**

| Path | Action | Lý do |
| :--- | :--- | :--- |
| `fe_didongviet_nextjs/src/app/admin/**`, `src/features/admin/**`, `src/components/layout/admin/**` | delete | Đã tách sang `fe_didongviet_admin` |
| `fe_didongviet_nextjs/src/app/api/admin/**`, `src/app/api/analytics/**`, `src/app/api/banners/upload/**` | delete | BFF Admin & lỗ hổng upload banner không auth (`api/banners/upload/route.ts:5-49`) |
| `fe_didongviet_nextjs/src/features/analytics/index.ts`, `features/inventory/index.ts`, `features/core/index.ts`, `src/lib/api-client.ts` | delete | Các file stub rỗng (2–5 dòng) không có nơi sử dụng |
| `fe_didongviet_nextjs/package.json` | edit | Chuyển lockfile sang `pnpm-lock.yaml`, gỡ deps admin/`react-icons`/`ts-morph`; nâng minor an toàn (`next@^16.5`, `eslint-config-next@^16.5`, `react@^19.3`, `tailwindcss@^4.3`, `zustand@^5.1`, `lucide-react@^1.88`, `shadcn@^4.24`, `radix-ui@^1.8`, `@types/node@^24`), giữ `typescript@^5` (vì `eslint-config-next` yêu cầu `<6.1.0`); thêm scripts `typecheck`, `test` |
| `fe_didongviet_nextjs/tsconfig.json`, `eslint.config.mjs`, `.env.example` | edit | Xóa `../CategorySelectDropdown.tsx` (`tsconfig.json:33`); bỏ tắt `@typescript-eslint/no-explicit-any` (`eslint.config.mjs:9-14`); thêm `REVALIDATE_SECRET` vào `.env.example` |
| `fe_didongviet_nextjs/src/middleware.ts` | edit | Triển khai kiểm tra `session_token` cookie bảo vệ `/profile/**` & `/checkout/**` (redirect `/login?redirect=...`) |
| `fe_didongviet_nextjs/src/app/api/auth/logout/route.ts`, `src/app/api/revalidate/route.ts` | edit / add | `logout` gọi BE `POST /api/v1/auth/logout` thu hồi session; tạo `POST /api/revalidate` kiểm tra `x-revalidate-secret` |
| `fe_didongviet_nextjs/src/features/auth/components/google-login/google-login-callback.tsx`, `actions.ts` | edit | Gửi raw `idToken` (JWT Google) về BE `POST /api/v1/auth/google-login` verify thay vì giải mã ở client |
| `fe_didongviet_nextjs/src/app/(shop)/page.tsx`, `src/components/chatbot/ChatProductCard.tsx`, `useChatbot.ts` | edit | Sửa link 404 `/category/<slug>` thành `/<slug>` và `/<categorySlug>/<productSlug>` |
| `fe_didongviet_nextjs/src/components/layout/header.tsx`, `footer.tsx`, `HeaderCategoriesDropdown.tsx`, `HeaderSearch.tsx` | edit | Bỏ `<Label asChild>` bọc `<Link>` ở `header.tsx:141-162`; thay `react-icons` bằng `lucide-react` |

## 2. Technical Approach

1. **Dọn sạch nhưng an toàn:** Kiểm tra `grep` toàn bộ import từ `@/features/admin`, `@/components/layout/admin`, `react-icons`, `recharts`, `xlsx-js-style`, `html2pdf.js`, `jspdf`, `ts-morph` trong `fe_didongviet_nextjs/src/` trước khi gỡ khỏi `package.json`.
2. **Bảo mật Middleware & Auth:**
   - `src/middleware.ts`: đọc cookie `session_token`; nếu truy cập `/profile/*` hoặc `/checkout/*` mà không có token $\rightarrow$ `NextResponse.redirect(new URL('/login', req.url))`. (Lưu ý đối chiếu tài liệu Next.js 16 trong `node_modules/next/dist/docs/` nếu Next 16 khuyến nghị `proxy.ts` hay vẫn hỗ trợ `middleware.ts`).
   - `src/app/api/auth/logout/route.ts`: gửi cookie `refreshToken` (hoặc body) tới `POST ${API_URL}/auth/logout` trước khi xóa `session_token` & `refreshToken`.
   - `google-login-callback.tsx`: gửi thẳng `token` (`idToken`) sang `googleLoginAction(idToken)` $\rightarrow$ BE `POST /api/v1/auth/google-login`.
3. **Next.js Revalidate Webhook:** `POST /api/revalidate` kiểm tra header `x-revalidate-secret === process.env.REVALIDATE_SECRET`, validate body `{ paths, tags }` bằng Zod, gọi `revalidatePath` / `revalidateTag`.
4. **Quy tắc ESLint `no-explicit-any`:** Khi bật lại `@typescript-eslint/no-explicit-any: 'error'` ở Plan 7, nếu còn `any` ở các file `(shop)` chưa refactor sang Plan 8 thì đổi tạm sang `warn` trong Plan 7 rồi khóa thành `error` ở task cuối Plan 8 (hoặc sửa dần trong Plan 8) — ghi rõ trong task T4 để `pnpm lint` không gãy giữa Plan 7 và Plan 8!

## 3. Implementation Tasks (Checklist)

- [x] T1: `fe_didongviet_nextjs/src/app/admin/**`, `src/features/admin/**`, `src/components/layout/admin/**`, `src/app/api/admin/**`, `src/app/api/analytics/**`, `src/app/api/banners/upload/**`, stub files - Xóa toàn bộ các file Admin, BFF Admin và 4 file stub rỗng (`features/analytics`, `features/inventory`, `features/core`, `lib/api-client.ts`) bằng lệnh xóa từng file an toàn (không xóa `public/banners/` trước khi chắc chắn đã copy sang BE) - Tiêu chí: `grep` không còn import tới `@/features/admin` hay `/api/admin` - Depends on: none
- [x] T2: `fe_didongviet_nextjs/src/components/layout/header.tsx`, `footer.tsx`, `HeaderCategoriesDropdown.tsx`, `HeaderSearch.tsx` - Thay `Fa*`, `BiCategory`, `MdClose` (`react-icons`) sang `lucide-react`; sửa `header.tsx:141-162` bỏ `<Label asChild>` bọc `<Link>` - Tiêu chí: `grep "react-icons"` trong `fe_didongviet_nextjs/src` trả về 0 kết quả - Depends on: T1
- [x] T3: `fe_didongviet_nextjs/package.json`, `pnpm-lock.yaml`, `tsconfig.json`, `.env.example`, `eslint.config.mjs` - Chuyển `package-lock.json` $\rightarrow$ `pnpm-lock.yaml`; gỡ `recharts`, `xlsx-js-style`, `html2pdf.js`, `jspdf`, `jspdf-autotable`, `react-icons`, `ts-morph`; nâng minor an toàn (`next@^16.5`, `eslint-config-next@^16.5`, `react@^19.3`, `react-dom@^19.3`, `tailwindcss@^4.3`, `@tailwindcss/postcss@^4.3`, `zustand@^5.1`, `lucide-react@^1.88`, `shadcn@^4.24`, `radix-ui@^1.8`, `@types/node@^24`) và GIỮ `typescript@^5` (không nâng TS 7 để tránh gãy `eslint-config-next`); xóa dòng `"../CategorySelectDropdown.tsx"` ở `tsconfig.json:33`; thêm `"typecheck": "tsc --noEmit"` và `"test"`; chuyển `@typescript-eslint/no-explicit-any` trong `eslint.config.mjs:12` từ `'off'` sang `'warn'` (sẽ khóa `'error'` ở Plan 8); thêm `REVALIDATE_SECRET` vào `.env.example`; chạy `pnpm install` - Tiêu chí: `pnpm-lock.yaml` sạch & `pnpm lint` chạy được - Depends on: T1, T2
- [x] T4: `fe_didongviet_nextjs/src/middleware.ts`, `src/app/api/auth/logout/route.ts`, `src/app/api/revalidate/route.ts` - **[Spec-locked Test]** Kiểm tra `node_modules/next/dist/docs/` cho `middleware`/`proxy` Next 16; bảo vệ `/profile/*` & `/checkout/*` trong `middleware.ts`; cập nhật `api/auth/logout` gọi BE `/auth/logout`; tạo `POST /api/revalidate` kiểm tra `x-revalidate-secret` (401 nếu sai secret); viết test cho `/api/revalidate` & `middleware` - Depends on: T3
- [x] T5: `fe_didongviet_nextjs/src/features/auth/components/google-login/google-login-callback.tsx`, `actions.ts` - Gửi `idToken` trực tiếp lên BE `POST /api/v1/auth/google-login` thay vì tự decode JWT client làm payload; bỏ `any` trong thư mục `features/auth/` - Tiêu chí: `pnpm typecheck` pass - Depends on: T3
- [x] T6: `fe_didongviet_nextjs/src/app/(shop)/page.tsx`, `src/components/chatbot/ChatProductCard.tsx`, `src/components/chatbot/useChatbot.ts` - Sửa toàn bộ `/category/<slug>` tại `page.tsx:64..179` thành `/<slug>`; sửa `ChatProductCard.tsx:26` và `useChatbot.ts:197` trỏ đúng route `/<categorySlug>/<productSlug>` (fallback `/search?q=...` nếu thiếu `categorySlug`) - Tiêu chí: click link xem tất cả & chatbot không còn 404 - Depends on: T3
- [x] T7: Verify tổng thể Plan 7 - Chạy `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build` tại `fe_didongviet_nextjs/`; cập nhật `.agents/docs/CODEBASE_ATLAS.md`, `srs_sdd/srs_sdd_fe_shop.md`, `CHANGELOG.md` - Depends on: T4, T5, T6

## 4. Verification & Testing

- Lệnh kiểm chứng trong `fe_didongviet_nextjs/`:
  - `pnpm lint`
  - `pnpm typecheck`
  - `pnpm test`
  - `pnpm build`
- `[Spec-locked Test]` trọng yếu:
  - `POST /api/revalidate` trả `401` khi thiếu/sai `x-revalidate-secret`, trả `200` khi hợp lệ.
  - Truy cập `/profile/info` hoặc `/checkout` khi chưa có cookie `session_token` bị redirect về `/login`.

## 5. Risks & Rollback

- **Rủi ro:** Xóa dependencies ở `package.json` khi còn file sót import gây lỗi `next build`. *Giảm thiểu:* Grep 100% trước T3 và chạy `pnpm build` ngay ở T7.
- **Rollback:** Khôi phục thư mục `admin` từ commit trước đó trên nhánh `dev` nếu cần đối chiếu.

## Changelog

- 2026-12-06: Khởi tạo `plan7.md` chi tiết cho `Gemini 4 Hydrogen (Medium)`; cập nhật `pnpm` & danh sách nâng cấp an toàn.

## Execution Log

- **2026-12-06:** Hoàn tất T1–T7 trên `fe_didongviet_nextjs/`:
  - T1: Xóa 123 file Admin/BFF Admin/stub rỗng; xử lý blocker B1 từ Independent Review (xóa link `/admin` khỏi `HeaderUserDropdown.tsx`).
  - T2: Thay `react-icons` sang `lucide-react` / inline SVG, bỏ `<Label asChild>` bọc `<Link>` ở `header.tsx`.
  - T3: Cập nhật `package.json`, tạo `pnpm-lock.yaml`, sửa `tsconfig.json`, `eslint.config.mjs` (`warn`), `.env.example`.
  - T4: Triển khai `middleware.ts` (`lib/auth-guard.ts`), `api/auth/logout`, `POST /api/revalidate` (`lib/revalidate.ts`) cùng 8/8 Spec-locked Tests pass (`node --test`).
  - T5: Sửa `google-login-callback.tsx` & `actions.ts` gửi raw `idToken`; bỏ `any` trong `features/auth/`.
  - T6: Sửa link `/category/<slug>` ở `(shop)/page.tsx`, `ChatProductCard.tsx`, `useChatbot.ts`.
  - T7: `pnpm test` (10/10 pass sau fix R1–R5), `pnpm typecheck` (0 errors), `pnpm build` (pass, 42/42 static pages); các file Plan 7 đạt **0 lint errors** (toàn app còn 38 lỗi baseline thuộc phạm vi `(shop)` do rule React 19 của `eslint-config-next@^16.5.0`, chuyển xử lý ở Plan 8); đã đồng bộ `CODEBASE_ATLAS.md` (`25` API routes, `proxy.ts`), `srs_sdd_fe_shop.md`, `SRS_SDD.md`, `CHANGELOG.md`.
