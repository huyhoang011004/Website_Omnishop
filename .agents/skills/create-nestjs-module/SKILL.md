---
name: create-nestjs-module
description: Tạo/mở rộng Module Backend NestJS chuẩn Layered Architecture (Controller -> Service -> Repository/ORM), Class DTO validation và Unit Tests.
---

# Quy Trình Tạo Module Backend NestJS

Áp dụng cùng các quy tắc tại `.agents/rules/stack-typescript.md` và `.agents/rules/stack-backend-nestjs.md` (không lặp lại trong file này).

## 1. Cấu Trúc Thư Mục Module Chuẩn

Đặt tại `<backend_dir>/src/modules/<module-name>/` (hoặc `<domain>/<module-name>/` nếu tách domain):

```text
<module-name>/
├── dto/
│   ├── create-<entity>.dto.ts
│   ├── update-<entity>.dto.ts
│   ├── query-<entity>.dto.ts
│   └── <entity>-response.dto.ts
├── repositories/                # Dùng khi tách tầng Repository (Mongoose / complex SQL)
│   └── <entity>.repository.ts
├── schemas/                     # Hoặc entities/ nếu dùng Mongoose/TypeORM
│   └── <entity>.schema.ts
├── specs/                       # Unit tests cho service, controller, state machine
│   ├── <entity>.service.spec.ts
│   └── <entity>.controller.spec.ts
├── controllers/                 # Tùy chọn khi module có >= 2 controllers
├── services/                    # Tùy chọn khi tách helper/worker services
├── <module-name>.controller.ts
├── <module-name>.service.ts
└── <module-name>.module.ts
```

## 2. Quy Trình 6 Bước Thực Thi

1. **Schema / Entity / Migration:** Khai báo model/schema; đánh Index cho field hay filter/sort/unique; ẩn trường nhạy cảm (`select: false` hoặc omit).
2. **DTOs (`dto/`):** Dùng `class-validator` + `class-transformer`; `query-*.dto.ts` giới hạn `limit` tối đa (ví dụ `Max(100)`).
3. **Repository / Data Layer:** Query đọc dùng `.lean().select(...)` / `select` tường minh; list API trả `data`, `total`, `page`, `totalPages`.
4. **Service:** Xử lý nghiệp vụ, transaction (`Prisma.$transaction` khi cần nguyên tử), validate quan hệ trước khi ghi.
5. **Controller & Module:** Gắn Auth/Roles Guard, validate `:id` bằng Pipe (`ParseUUIDPipe`/`ParseIntPipe`/`ParseObjectIdPipe`), đăng ký vào module cha.
6. **Unit Test & Docs:** Viết test trong `specs/` (happy path + edge/error) và cập nhật `DATABASE_DICTIONARY.md` (nếu đổi schema) + `CODEBASE_ATLAS.md`.

## 3. Checklist Kiểm Định

- [ ] Tuân thủ phân tầng `Controller -> Service -> Repository/ORM` và quy chuẩn `stack-backend-nestjs.md`.
- [ ] List API có phân trang, index phù hợp; `:id` và DTO có validation đầy đủ.
- [ ] Unit test và `lint`, `tsc --noEmit`, `test`, `build` pass theo `.agents/project.json`.
