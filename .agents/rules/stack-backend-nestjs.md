---
trigger: glob
globs: "**/*.{controller,service,module,repository,schema,dto,guard,interceptor,filter}.ts"
description: Quy chuẩn phát triển Backend NestJS (Layered Architecture, DTO validation, DB access & bảo mật).
---

# Quy Chuẩn Backend NestJS (Stack Pack)

- **Phân tầng nghiêm ngặt:** `Controller` $\rightarrow$ `Service` $\rightarrow$ `Repository / Data Layer` $\rightarrow$ `Database`.
  - **Controller:** Chỉ nhận request, validate qua DTO/Pipes, gọi Service và trả response. Không đặt business logic hoặc query DB trong Controller.
  - **Service:** Xử lý nghiệp vụ; tránh circular dependency giữa các module.
  - **DB Access:** Khi dự án dùng Repository Pattern (Mongoose/Prisma/TypeORM), mọi truy vấn nằm trong Repository/DAO hoặc Service chuyên trách theo quy ước tại `.agents/project.json`, không inject Model/ORM thẳng vào Controller.
- **DTO & Validation:** Mọi `@Body()` và `@Query()` dùng Class DTO với `ValidationPipe` (`whitelist: true`, `transform: true`). Object/array lồng nhau dùng đủ bộ `@IsDefined()`, `@ValidateNested()`, `@Type(() => NestedDto)`.
- **Truy vấn, Thời gian & Hiệu năng:**
  - Read-only query chỉ select các field cần thiết (`.lean().select(...)` với Mongoose; `select` tường minh với Prisma/TypeORM).
  - Mọi list API bắt buộc phân trang và giới hạn `limit` tối đa (`<= 100`); đánh Index cho field hay filter/sort; dùng Aggregation thay cho load toàn bộ collection vào RAM.
  - Không truyền object filter thô từ client vào query; escape ký tự đặc biệt trước `$regex`; validate ID đầu vào (`ParseObjectIdPipe` hoặc UUID pipe) để tránh crash 500.
  - Múi giờ nghiệp vụ chuẩn `Asia/Ho_Chi_Minh` (`GMT+7`) qua helper dùng chung; giữ thống nhất Response Wrapper `{ success, message, data }` qua Global Interceptor & ExceptionFilter (tránh bọc trùng lớp `data`).
- **Bảo mật, Concurrency & Lỗi:** Không trả field nhạy cảm (`password`, `token`, `secret`, `hash`, `otpCode`); mọi giao dịch trừ kho/FlashSale/Voucher/IPN dùng MongoDB Transaction + điều kiện nguyên tử; dùng NestJS built-in exceptions (`NotFoundException`, `BadRequestException`, `ConflictException`, `ForbiddenException`), không nuốt lỗi trong `try/catch` rỗng.
- **Test:** Viết unit test cho Service (mock Repository/ORM) và test hồi quy cho bugfix/luồng trọng yếu.
