---
trigger: model_decision
description: Quy chuẩn sử dụng CLI phụ (opencode, kilocode) cho các tác vụ nhỏ, lặp lại hoặc độc lập để tiết kiệm quota model chính (chỉ nạp khi gọi hoặc đánh dấu [Auxiliary CLI]).
---

# Quy Chuẩn Sử Dụng CLI Phụ (Auxiliary CLI)

Mục tiêu: Giảm tải quota cho model chính bằng cách đẩy các tác vụ nhỏ, lặp lại hoặc độc lập sang CLI phụ (`opencode`, `kilocode`).

## Các CLI & Model phụ đang dùng
- **`opencode`:**
  - `opencode/deepseek-v4.1-flash-free` (DeepSeek V4.1 Flash Free)
  - `openrouter/nvidia/nemotron-3-ultra-550b-a55b:free` (Nemotron 3 Ultra Free qua OpenRouter)
- **`kilocode`:**
  - `nvidia/nemotron-3-ultra-550b-a55b:free` (Nemotron 3 Ultra Free)

## 1. Khi nào ĐƯỢC gọi CLI phụ
- Sửa UI nhỏ: CSS/Tailwind, layout, spacing, text, icon, màu sắc, responsive.
- Viết boilerplate: DTO, TypeScript types/interfaces, mock data, component CRUD đơn giản **sau khi đã có plan hoặc interface rõ ràng**.
- Viết unit test cho hàm thuần (pure functions) hoặc service đã ổn định.
- Giải thích hoặc xử lý lỗi lint/typecheck/build lẻ tẻ trên 1–2 file.

## 2. Khi nào KHÔNG gọi CLI phụ (giữ ở Agent chính)
- Lập `/plan`, thiết kế kiến trúc, đổi DB schema hoặc API contract.
- Logic nghiệp vụ phức tạp, luồng tích hợp BE–FE nhiều module.
- Chạy `/review` độc lập hoặc kiểm chứng DoD cuối plan.

## 3. Giới hạn phạm vi CLI phụ được phép đọc
- **ĐƯỢC PHÉP đọc:**
  - Đúng các file code mục tiêu cần sửa hoặc viết test.
  - File plan liên quan (`.agents/docs/plans/plan<N>.md`) nếu cần đối chiếu yêu cầu.
  - `package.json`, `tsconfig.json`, hoặc file cấu hình test/lint khi cần chạy kiểm tra.
- **CẤM đọc / truy cập:**
  - Mọi file `.env*` (trừ `.env.example`), API keys, credentials, secrets.
  - Thư mục `.git/`, `node_modules/`, và các file nhạy cảm ngoài phạm vi task.
  - Không tự ý đọc lan man toàn bộ `.agents/docs/` hoặc các module không liên quan.

## 4. Quy tắc an toàn khi phối hợp
- **Không chạy song song** CLI phụ và agent chính trên cùng một file.
- Sau khi CLI phụ hoàn thành, luôn kiểm tra lại bằng `git diff` trước khi tiếp tục ở agent chính.

## 5. Cơ chế Fallback khi hết quota / rate limit
1. Chạy mặc định bằng `opencode` (`opencode/deepseek-v4.1-flash-free`).
2. Nếu model đang gọi báo hết quota / rate limit -> chuyển sang model phụ khác (`openrouter/nvidia/nemotron-3-ultra-550b-a55b:free` trên `opencode` hoặc `kilocode`).
3. Nếu tất cả các model CLI phụ đều báo hết -> quay lại **Antigravity (model chính)** thực hiện tiếp.
