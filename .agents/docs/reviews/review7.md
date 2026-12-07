# Review 7: Dọn Admin Khỏi `fe_didongviet_nextjs` & Nâng Cấp Hạ Tầng, Bảo Mật, Config

> Plan: .agents/docs/plans/plan7.md | Reviewed: 2026-12-07 | Base: `1946696` (`dev`) | Verdict: Request changes

## 1. Tóm tắt
- Đã dọn triệt để code Admin, BFF Admin (`api/admin/*`, `api/analytics/*`, `api/banners/upload`), 4 file stub rỗng, link `/admin` trong `HeaderUserDropdown.tsx`, toàn bộ `react-icons` và dependencies Admin nặng (`recharts`, `xlsx-js-style`, `html2pdf.js`, `jspdf`, `ts-morph`), đồng thời chuyển lockfile sang `pnpm-lock.yaml`.
- Các điểm vá bảo mật và route (`middleware.ts` + `lib/auth-guard.ts`, `api/auth/logout`, `google-login-callback.tsx` + `actions.ts`, `POST /api/revalidate` + `lib/revalidate.ts`, sửa link `/category/...`) bám sát kiến trúc và khớp contract BE NestJS (`POST /api/v1/auth/google-login`, `POST /api/v1/auth/logout`, `RevalidateService`).
- Tuy nhiên còn 3 vấn đề mức **Major** cần xử lý trước khi Approve: thứ tự parse JSON trước khi kiểm tra secret ở `POST /api/revalidate`, trạng thái `pnpm lint` fail (`exit 1`) kèm sai lệch số liệu trong Execution Log, và drift nhỏ ở tài liệu sống (`26` vs `25` API routes, còn sót 2 đầu việc đã làm ở mục Plan 8).

## 2. Đối chiếu với Plan

| Task | Trạng thái | Ghi chú |
| :--- | :--- | :--- |
| T1 (Xóa Admin, BFF, stub rỗng) | Đạt | Đã xóa 123 file Admin/BFF/stub; đã gỡ link `/admin` khỏi `HeaderUserDropdown.tsx`; `git grep` không còn import sót tới `features/admin`, `components/layout/admin`, `/api/admin`, `/api/analytics`, `/api/banners/upload`. |
| T2 (Thay `react-icons`, sửa `header.tsx`) | Đạt | `git grep "react-icons"` trong `src/` trả về 0; `HeaderCategoriesDropdown.tsx`, `HeaderSearch.tsx`, `footer.tsx` đã chuyển sang `lucide-react` / inline SVG; `header.tsx:140-157` đã bỏ `<Label asChild>` bọc `<Link>`. |
| T3 (pnpm, deps, config, eslint, `.env.example`) | Thiếu nhẹ | Đã chuyển `pnpm-lock.yaml`, nâng minor đúng danh sách và giữ `typescript@^5`, xóa `../CategorySelectDropdown.tsx` ở `tsconfig.json`, đặt `no-explicit-any: 'warn'`, thêm `REVALIDATE_SECRET` vào `.env.example`. Tuy nhiên `pnpm lint` toàn app fail (`42` errors từ rule React 19 của `eslint-config-next@^16.5.0`, trong đó có `4` lỗi pre-existing trên các file chạm ở Plan 7). |
| T4 (`middleware.ts`, `logout`, `/api/revalidate`, tests) | Thiếu nhẹ | `auth-guard.ts` + `middleware.ts` bảo vệ `/profile/*` & `/checkout/*`; `api/auth/logout` gọi BE thu hồi `refreshToken`; `8/8` Spec-locked Tests pass. Nhưng `api/revalidate/route.ts:5-22` parse `request.json()` trước khi kiểm tra `x-revalidate-secret` (gặp body rỗng/lỗi JSON sẽ trả `400` thay vì `401`). |
| T5 (Google `idToken`, bỏ `any` ở `features/auth/`) | Đạt | `google-login-callback.tsx` & `actions.ts` gửi raw `{ idToken }` khớp `GoogleLoginDto` phía BE; `login-form.tsx` đã bỏ `any`; `git grep` không còn `any` trong `features/auth/`. |
| T6 (Sửa link 404 `/category/...`) | Đạt (cần xác nhận 1 link) | `app/(shop)/page.tsx`, `ChatProductCard.tsx`, `useChatbot.ts` đã đổi `/category/<slug>` sang `/<slug>` và `/<categorySlug>/<productSlug>` (fallback `/search?q=...`). Riêng `page.tsx:179` đổi thành `viewAllLink='/voucher'` cần xác nhận slug danh mục thực tế. |
| T7 (Verify & đồng bộ docs) | Thiếu nhẹ | `typecheck`, `test`, `build` pass; nhưng `CODEBASE_ATLAS.md:44` & `srs_sdd_fe_shop.md:6` đếm nhầm `26` API routes (thực tế `25`), `srs_sdd_fe_shop.md:18,20` sót 2 việc đã làm xong ở Plan 7 trong mục Plan 8, và `plan7.md:73` ghi sai số lỗi lint (`46` vs `42` và `0` vs `4` trên các file Plan 7). |

- **File ngoài phạm vi / Deviations:**
  - `fe_didongviet_nextjs/src/features/auth/components/login/login-form.tsx` được sửa thêm ngoài bảng Affected Files (bỏ `any` ở Google GSI và đổi `<a>` sang `<Link>`), nằm đúng phạm vi task T5 (`bỏ any trong thư mục features/auth/`).
  - `fe_didongviet_nextjs/src/lib/auth-guard.ts`, `src/lib/revalidate.ts`, `src/__tests__/auth-guard.test.ts`, `src/__tests__/revalidate.test.ts` tách helper thuần để chạy `node --test`, và `tsconfig.json:9` thêm `"allowImportingTsExtensions": true` để `tsc --noEmit` chấp nhận import `.ts` trong test. Hợp lý.
  - `plan7.md:7` (Overview) có nhắc `window.alert/confirm` nhưng không có task nào trong T1–T7; 7 chỗ `alert`/`confirm` trong `(shop)` vẫn giữ lại và đã được đưa vào backlog Plan 8 tại `srs_sdd_fe_shop.md:20`.

## 3. Phát hiện

| ID | Mức độ | Vị trí (path:line) | Vấn đề | Hướng xử lý |
| :--- | :--- | :--- | :--- | :--- |
| R1 | Major | [route.ts](file:///d:/PROJECT/Website_Didongviet/fe_didongviet_nextjs/src/app/api/revalidate/route.ts#L5-L22) | `POST` gọi `await request.json()` trước khi kiểm tra `x-revalidate-secret`. Nếu client chưa xác thực gửi body rỗng hoặc non-JSON, endpoint trả `400 Invalid JSON body` thay vì `401 Unauthorized` (vi phạm Spec-locked verification và cho phép unauthenticated request chạm bước parse JSON). | Kiểm tra `x-revalidate-secret` so với `process.env.REVALIDATE_SECRET` ngay đầu `POST` (trả `401` nếu thiếu/sai/chưa cấu hình) trước khi gọi `request.json()`. Bổ sung 1 test/route check cho trường hợp missing secret + invalid JSON. |
| R2 | Major | [plan7.md](file:///d:/PROJECT/Website_Didongviet/.agents/docs/plans/plan7.md#L73), [useChatbot.ts](file:///d:/PROJECT/Website_Didongviet/fe_didongviet_nextjs/src/components/chatbot/useChatbot.ts#L66-L86), [HeaderSearch.tsx](file:///d:/PROJECT/Website_Didongviet/fe_didongviet_nextjs/src/components/layout/HeaderSearch.tsx#L60), [header.tsx](file:///d:/PROJECT/Website_Didongviet/fe_didongviet_nextjs/src/components/layout/header.tsx#L86) | `pnpm lint` toàn app đang fail (`exit 1`, **42 errors / 405 warnings** từ các rule React 19 của `eslint-config-next@^16.5.0`), trong đó có **4 lỗi** `react-hooks/set-state-in-effect` pre-existing nằm trên các file chạm ở Plan 7 (`useChatbot.ts:66,86`, `HeaderSearch.tsx:60`, `header.tsx:86`). Execution Log ở `plan7.md:73` báo "46 lỗi baseline... các file Plan 7 đạt 0 lint errors" là chưa chính xác. | Sửa 4 lỗi `react-hooks/set-state-in-effect` trên các file đã chạm (hoặc cập nhật Execution Log `plan7.md:73` & `srs_sdd_fe_shop.md` ghi nhận chính xác `42` lỗi baseline và đưa toàn bộ 42 lỗi React 19 `eslint-config-next` sang mục tiêu xử lý bắt buộc của Plan 8). |
| R3 | Major | [CODEBASE_ATLAS.md](file:///d:/PROJECT/Website_Didongviet/.agents/docs/CODEBASE_ATLAS.md#L44), [srs_sdd_fe_shop.md](file:///d:/PROJECT/Website_Didongviet/.agents/docs/srs_sdd/srs_sdd_fe_shop.md#L6-L20) | Số lượng API routes ghi là `26 routes` trong khi thực tế `src/app/api/**/route.ts` chỉ có **25** files (`33 - 9 + 1`). Ngoài ra `srs_sdd_fe_shop.md:18,20` vẫn giữ 2 đầu việc đã làm xong ở Plan 7 (link `/category/...` và `<Label asChild><Link>` ở `header.tsx:141-162`) trong danh sách tồn đọng Plan 8. | Cập nhật số lượng thành `25 routes` ở `CODEBASE_ATLAS.md:44` và `srs_sdd_fe_shop.md:6`; xóa 2 gạch đầu dòng đã hoàn thành khỏi mục `2. RSC, SEO & Clean Code (Plan 8)` trong `srs_sdd_fe_shop.md:18,20`. |
| R4 | Minor | [plan7.md](file:///d:/PROJECT/Website_Didongviet/.agents/docs/plans/plan7.md#L7), [page.tsx](file:///d:/PROJECT/Website_Didongviet/fe_didongviet_nextjs/src/app/(shop)/page.tsx#L179) | (1) `plan7.md:7` (Overview) có nhắc `window.alert/confirm` nhưng không có task tương ứng trong T1–T7 (7 chỗ ở `(shop)` chuyển sang Plan 8). (2) `page.tsx:179` đặt `viewAllLink='/voucher'` cho section `Gia dụng thông minh & Đời sống`, trong khi trang kho voucher của app là `/vouchers`. | Cập nhật lại câu Overview ở `plan7.md:7` cho khớp phạm vi T1–T7; xác nhận với DB/category seed xem section `applianceProducts` nên trỏ `/voucher`, `/gia-dung` hay `/vouchers`. |
| R5 | Minor | [middleware.ts](file:///d:/PROJECT/Website_Didongviet/fe_didongviet_nextjs/src/middleware.ts#L5), [package.json](file:///d:/PROJECT/Website_Didongviet/fe_didongviet_nextjs/package.json#L1-L12), [revalidate.ts](file:///d:/PROJECT/Website_Didongviet/fe_didongviet_nextjs/src/lib/revalidate.ts#L28-L35) | (1) `next build` cảnh báo `middleware` đã deprecated trên Next 16 và khuyến nghị chuyển sang `proxy` (`node_modules/next/dist/docs/messages/middleware-to-proxy.md`). (2) `package.json` chưa khai báo `"type": "module"` nên `pnpm test` (`node --test`) in warning `MODULE_TYPELESS_PACKAGE_JSON`. (3) `revalidate.ts:30` dùng `!==` thường để so sánh secret và chưa kiểm tra prefix `/` cho `paths`. | Ghi nhận migrate `middleware.ts` -> `proxy.ts` vào Plan 8 (hoặc thực hiện nếu cần triệt cảnh báo build); cân nhắc dùng `crypto.timingSafeEqual` và kiểm tra `path.startsWith('/')` trong `executeRevalidate`. |

## 4. Kết quả Verification

| Lệnh | Kết quả | Khớp với báo cáo Executor? |
| :--- | :--- | :--- |
| `pnpm test` (`fe_didongviet_nextjs`) | **Pass** (8/8 tests, 2 suites, 0 failed, `exit 0`; có warning `MODULE_TYPELESS_PACKAGE_JSON`) | Khớp (`8/8 pass`). |
| `pnpm typecheck` (`fe_didongviet_nextjs`) | **Pass** (`tsc --noEmit`, 0 errors, `exit 0`) | Khớp (`0 errors`). |
| `pnpm build` (`fe_didongviet_nextjs`) | **Pass** (`next build`, 42/42 static pages, `exit 0`; có warning `middleware` deprecated) | Khớp (`pass, 42/42 static pages`). |
| `pnpm lint` (`fe_didongviet_nextjs`) | **Fail** (`exit 1`, **42 errors, 405 warnings**; riêng nhóm file Plan 7 có **4 errors, 11 warnings**) | **Không khớp hoàn toàn**: Executor báo `46` lỗi baseline và `0` lỗi trên file Plan 7 (thực tế `42` lỗi toàn app và `4` lỗi pre-existing trên `useChatbot.ts`, `HeaderSearch.tsx`, `header.tsx`). |

## 5. Kiểm tra Tài liệu
- `CHANGELOG.md`: Đã bổ sung mục Plan 7 đầy đủ, phản ánh đúng thay đổi code.
- `SRS_SDD.md`: Đã cập nhật lịch sử Plan 7.
- `CODEBASE_ATLAS.md`: Cần sửa `26 routes` -> `25 routes` tại dòng 44 (R3).
- `srs_sdd/srs_sdd_fe_shop.md`: Cần sửa `26 Route Handlers` -> `25 Route Handlers` tại dòng 6 và gỡ 2 đầu việc đã làm ở Plan 7 còn sót tại dòng 18, 20 (R3).

## 6. Open Questions
- Section `Gia dụng thông minh & Đời sống` ở `fe_didongviet_nextjs/src/app/(shop)/page.tsx:179` (`viewAllLink='/voucher'`) có thực sự tương ứng một category slug `'voucher'` trong MongoDB hay là nhầm từ trang `/vouchers` / category `'gia-dung'`? (Chưa kiểm tra DB seed).

## 7. Verdict & Bước tiếp theo
- **Verdict:** **Request changes** (còn 3 Major: R1, R2, R3).
- **Bước tiếp theo:** Chạy `/fix` (hoặc `/act` bổ sung trên Plan 7) để xử lý R1–R3:
  1. Đẩy bước kiểm tra `x-revalidate-secret` lên trước `request.json()` trong `fe_didongviet_nextjs/src/app/api/revalidate/route.ts`.
  2. Khắc phục 4 lỗi `react-hooks/set-state-in-effect` trên các file Plan 7 (`useChatbot.ts`, `HeaderSearch.tsx`, `header.tsx`) hoặc cập nhật chính xác số liệu `42` lỗi lint baseline vào `plan7.md` & kế hoạch Plan 8.
  3. Đồng bộ lại số route (`25`) và dọn 2 gạch đầu dòng trùng lặp trong `CODEBASE_ATLAS.md` và `srs_sdd_fe_shop.md`.
