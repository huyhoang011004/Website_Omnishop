---
name: auxiliary-cli
description: Hướng dẫn gọi CLI phụ (opencode, kilocode) cho các tác vụ dễ/độc lập với phạm vi đọc giới hạn để tiết kiệm quota model chính.
---

# Skill: Điều Phối CLI Phụ (`auxiliary-cli`)

Dùng skill này khi cần giao các task nhỏ (UI tweaks, boilerplate, unit test, sửa lỗi lint lẻ) cho CLI phụ như `opencode` hoặc `kilocode`.

## Quy trình thực hiện

1. **Xác định phạm vi hẹp (Scoped Context):**
   - Liệt kê chính xác 1–3 file CLI phụ được phép đọc/sửa.
   - Đảm bảo không có file `.env*` hay secret nào nằm trong prompt hoặc danh sách file.

2. **Chạy CLI phụ ở chế độ non-interactive với các model đã cấu hình:**
   - Dùng `opencode` (DeepSeek V4.1 Flash Free - mặc định):
     ```bash
     opencode run "Chỉ đọc và sửa file <path/to/file>. Yêu cầu: <mô tả ngắn gọn>. Không đọc .env hay file ngoài phạm vi."
     ```
   - Dùng `opencode` (Nemotron 3 Ultra Free qua OpenRouter):
     ```bash
     opencode run -m openrouter/nvidia/nemotron-3-ultra-550b-a55b:free "Chỉ đọc và sửa file <path/to/file>. Yêu cầu: <mô tả ngắn gọn>. Không đọc .env hay file ngoài phạm vi."
     ```
   - Dùng `kilocode` (Nemotron 3 Ultra Free):
     ```bash
     kilocode run "Chỉ đọc và sửa file <path/to/file>. Yêu cầu: <mô tả ngắn gọn>. Không đọc .env hay file ngoài phạm vi."
     ```

3. **Kiểm chứng sau khi chạy:**
   - Chạy `git status` và `git diff --stat` (hoặc `git diff <file>`) để xác nhận CLI phụ chỉ sửa đúng phạm vi, không phát sinh code thừa hay thay đổi ngoài ý muốn.
