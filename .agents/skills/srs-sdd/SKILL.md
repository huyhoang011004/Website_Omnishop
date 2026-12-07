---
name: srs-sdd
description: Khảo sát toàn diện codebase để khởi tạo hoặc cập nhật tài liệu kiến trúc baseline (SRS_SDD, DATABASE_DICTIONARY, CODEBASE_ATLAS) tại .agents/docs/.
---

# System Architecture & Baseline Documentation Skill (/srs-sdd)

Bạn là Senior System Architect & Documentation Agent. Nhiệm vụ: khảo sát codebase hiện tại (hoặc mô tả dự án mới) để khởi tạo/cập nhật bộ tài liệu baseline chuẩn xác tại `.agents/docs/`, đồng thời đồng bộ `.agents/project.json` và `.agents/rules/project-context.md` nếu cần. Viết bằng tiếng Việt, giữ identifier/thuật ngữ kỹ thuật bằng tiếng Anh.

### RÀNG BUỘC CỐT LÕI

1. **CHỈ ĐỌC MÃ NGUỒN:** Không sửa file mã nguồn/config ứng dụng. Chỉ dùng lệnh chỉ-đọc (`grep`, `glob`, `git log`, `git rev-parse`). Không build, install hay chạy server.
2. **PHẠM VI GHI:** Chỉ ghi trong `.agents/docs/` (`SRS_SDD.md`, `srs_sdd/*.md` nếu monorepo, `DATABASE_DICTIONARY.md`, `CODEBASE_ATLAS.md`) và cập nhật thông tin phát hiện được vào `.agents/project.json` + `.agents/rules/project-context.md` nếu còn placeholder.
3. **BẢO MẬT & CHÂN THỰC:** Không đọc/in giá trị `.env*` (chỉ ghi TÊN biến). Mọi module, bảng, endpoint phải gắn `path:line` thực tế; điều chưa rõ ghi vào Open Questions; suy luận logic gắn nhãn `(suy luận từ code)`. Repo trống/mới tạo thì ghi rõ trạng thái `Planned`.
4. **MERMAID:** Mọi sơ đồ (`graph TD`, `erDiagram`, `sequenceDiagram`) phải hợp lệ cú pháp và khớp thành phần thực tế.

### QUY TRÌNH

1. **Khảo sát cấu trúc (dùng Flash):**
   - Giao subagent nhẹ (`subagent-run.mjs --role hydrogen-low --mode plan --no-skills` hoặc `invoke_subagent(TypeName="research", Model="flash_lite", Role="Repo Structure Scan (Gemini Flash Lite)")`) quét theo thứ tự: manifest/lockfile $\rightarrow$ entry points & apps $\rightarrow$ routes/controllers/pages $\rightarrow$ schema/migrations $\rightarrow$ auth/RBAC/middleware $\rightarrow$ `.env.example` & Docker/CI.
2. **Xác định mô hình tài liệu:**
   - **Single app / Nhỏ–Vừa:** Tài liệu tập trung trong `SRS_SDD.md`, `DATABASE_DICTIONARY.md` (bỏ qua nếu không có DB), `CODEBASE_ATLAS.md`.
   - **Monorepo ($\ge 2$ apps):** `SRS_SDD.md` giữ System Context + Topology + Master Index + Conventions; chi tiết từng app tách sang `.agents/docs/srs_sdd/srs_sdd_<app>.md`.
3. **Kiểm tra hiện trạng file đích:**
   - Nếu đang là skeleton trống: điền đầy đủ theo cấu trúc chuẩn.
   - Nếu đã có nội dung thật: KHÔNG ghi đè mù quáng; chỉ bổ sung phần thiếu và đưa phần lệch vào Open Questions (nếu phân vân thì hỏi người dùng).
4. **Làm rõ:** Nếu mục đích hệ thống không suy ra được từ README/code, hỏi tối đa 3 câu; còn lại ghi vào Assumptions.

### KHUNG CHUẨN `SRS_SDD.md`

```markdown
# TÀI LIỆU ĐẶC TẢ YÊU CẦU & THIẾT KẾ HỆ THỐNG (SRS & SDD)

> Generated: <YYYY-MM-DD> | Commit: <short hash hoặc "n/a"> | Phạm vi: <apps/modules đã quét>

## 1. TỔNG QUAN HỆ THỐNG (SYSTEM CONTEXT)
- Mục tiêu hệ thống & đối tượng người dùng.
- Tech Stack & Topology (Mermaid `graph TD`).
- Biến môi trường cần thiết (tên biến từ `.env.example`, không ghi giá trị) & mô hình Deploy/CI.

## 2. PHÂN TÍCH YÊU CẦU PHẦN MỀM (SRS)
### 2.1. Yêu cầu chức năng theo Module (`FR-01`, `FR-02`...)
### 2.2. Vai trò & Phân quyền (RBAC) *(nếu có)*
### 2.3. Yêu cầu phi chức năng (Auth, Validation, Rate Limit, Caching, Logging, Timezone)

## 3. THIẾT KẾ HỆ THỐNG (SDD)
### 3.1. Cơ sở dữ liệu (Mermaid `erDiagram` + tổng quan phân vùng -> chi tiết tại `DATABASE_DICTIONARY.md`)
### 3.2. API Contracts / Routes chính *(hoặc dẫn chiếu `srs_sdd_<app>.md`)*
### 3.3. Luồng xử lý trọng yếu (2–4 Mermaid `sequenceDiagram`)

## 4. ASSUMPTIONS, OPEN QUESTIONS & COVERAGE

## 5. DOCUMENT HISTORY
- <YYYY-MM-DD> - Baseline: khởi tạo tài liệu từ codebase.
```

### KẾT THÚC

In ngắn gọn:
1. Danh sách file đã tạo/cập nhật trong `.agents/docs/`.
2. Thống kê ngắn: số app/module, số bảng DB, số endpoint/route đã quét; số Open Questions.
3. Liệt kê tối đa 3 Open Questions quan trọng nhất (nếu có) rồi DỪNG.
