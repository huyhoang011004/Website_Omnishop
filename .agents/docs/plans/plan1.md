# Plan 1: Chuẩn Hóa `.agents/`, Gỡ `.clinerules/` & Dựng Tài Liệu Baseline

> Status: Done | Created: 2026-12-06 | Executed by: Gemini 4 Hydrogen (XHigh)

## 1. Overview & Affected Files

- **Mục tiêu:** Chuyển `.agents/` từ template sang cấu hình thực tế của dự án Di Động Việt, gỡ bỏ hệ thống rule cũ `.clinerules/` & `.clineignore` gây xung đột, tạo nhánh `dev` từ `main` và dựng đầy đủ 4 trụ cột tài liệu + `srs_sdd/` theo mô hình monorepo.
- **Out of scope:** Không sửa mã nguồn `be_didongviet_expressjs/` hay `fe_didongviet_nextjs/`.
- **Files ảnh hưởng:**
  - `.agents/project.json` (edit) — điền 4 apps (`fe-shop`, `fe-admin`, `be-nestjs`, `be-express`), `pnpm`, `mongodb/mongoose`, bật `codeGuards`.
  - `.agents/rules/project-context.md`, `stack-frontend-web.md`, `stack-backend-nestjs.md` (edit) — điền domain, bất biến hệ thống, chuẩn `radix-nova`, chuẩn NestJS.
  - `.agents/docs/SRS_SDD.md`, `DATABASE_DICTIONARY.md`, `CODEBASE_ATLAS.md`, `CHANGELOG.md`, `srs_sdd/srs_sdd_be.md`, `srs_sdd/srs_sdd_fe_shop.md`, `srs_sdd/srs_sdd_fe_admin.md` (edit/add).
  - `.clinerules/*`, `.clineignore` (delete) — loại bỏ rule cũ mâu thuẫn (`snake-case`, `shared/`, schema cũ 15 collections).

## 2. Technical Approach

- Giữ nguyên cả 3 stack rules trong `.agents/rules/` (`stack-typescript.md`, `stack-frontend-web.md`, `stack-backend-nestjs.md`) và toàn bộ skills do kiến trúc đích dùng đủ 3 stack (Next.js 16 + React Vite + NestJS).
- Tách lộ trình chuyển đổi & tối ưu tiếp theo thành 7 plan chi tiết (`plan2.md`–`plan8.md`) để `Gemini 4 Hydrogen (Medium)` thực thi từng bước an toàn.

## 3. Implementation Tasks (Checklist)

- [x] T1: Tạo nhánh `dev` từ `main` và gỡ `.clinerules/*`, `.clineignore` bằng `git rm` - Kiểm chứng `git status` sạch, không còn `.clinerules/` - Depends on: none
- [x] T2: `.agents/project.json` & `.agents/rules/*` - Đặt `"initialized": true`, khai báo 4 apps, bật `noAny`, `vnDateHelpers`, `layeredControllerNoOrm`, `forbidParseFloatDirs`, cập nhật `project-context.md` và `stack-*.md` - Depends on: T1
- [x] T3: `.agents/docs/*` & `srs_sdd/*` - Dựng baseline từ 17 Mongoose models, 18 BE modules, 21 `(shop)` routes, 7 `(auth)` routes, 14 `admin` routes, 33 BFF routes - Depends on: T2
- [x] T4: `.agents/docs/plans/plan2.md`..`plan8.md` - Chia nhỏ lộ trình chuyển đổi & tối ưu hóa chi tiết cho `Gemini 4 Hydrogen (Medium)` - Depends on: T3

## 4. Verification & Testing

- Kiểm tra JSON hợp lệ cho `.agents/project.json` và test thử `.agents/hooks/guard.js`.
- Kiểm tra không còn thư mục `.clinerules/` hoặc `.clineignore`.

## 5. Risks & Rollback

- Nếu cần khôi phục `.clinerules/`, lấy lại từ commit gốc `14987d0` trên nhánh `main`.

## Execution Log

- 2026-12-06: Đã thực thi xong T1–T4 trên nhánh `dev` trong phiên Gemini 4 Hydrogen (High/XHigh). Đã gỡ `.clinerules/*` + `.clineignore`, cập nhật `.agents/project.json` + rules + baseline docs và tách lộ trình thành `plan2.md`–`plan8.md`.

## Changelog

- 2026-12-06: Cập nhật `packageManager: "pnpm"`, xóa `flash.json` & `.next/` ở root, kiểm tra phiên bản nâng cấp an toàn cho Plan 2–8.
