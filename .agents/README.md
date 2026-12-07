# Hướng Dẫn Vận Hành `.agents/` Trong Dự Án

Thư mục `.agents/` là trung tâm điều phối quy chuẩn kỹ thuật, tự động hóa kiểm tra và quy trình làm việc của Antigravity trong dự án này.

## 1. Khởi tạo lần đầu (khi mới đặt `.agents/` vào dự án)

Nếu `project.json` vẫn ở trạng thái `"initialized": false`, hãy chạy:
- `/init-project <mô tả dự án & tech stack>` (nếu là dự án mới từ đầu)
- `/srs-sdd` (nếu đặt `.agents/` vào một codebase đã có sẵn code)

## 2. Bộ Lệnh / Skills Chính

| Lệnh / Skill | Khi nào dùng | Đầu ra chính |
| :--- | :--- | :--- |
| **`/init-project`** | Ngày 0: mới tạo dự án | Cấu hình `project.json`, lọc rules/skills theo stack, dựng skeleton `docs/`, `.env.example`, nhánh `dev` |
| **`/plan`** | Tính năng mới, đổi DB/API, refactor lớn | `.agents/docs/plans/plan<N>.md` (chưa sửa code) |
| **`/act`** | Triển khai theo `plan<N>.md` đã duyệt | Code + verify DoD + conditional docs sync + commit/push `dev` |
| **`/fix`** | Bug hoặc thay đổi nhỏ ($\le$ 5 file, không đổi schema/API/kiến trúc) | Pha 1 sửa + test hồi quy rồi dừng chờ duyệt; Pha 2 verify + changelog + commit/push |
| **`/review`** | Kiểm tra độc lập sau `/act` hoặc `/fix` | `.agents/docs/reviews/review<N>.md` (chỉ đọc, không sửa code) |
| **`/srs-sdd`** | Khởi tạo / cập nhật baseline kiến trúc | `SRS_SDD.md`, `DATABASE_DICTIONARY.md`, `CODEBASE_ATLAS.md` |
| **`/docs-sync`** | Đối chiếu & đồng bộ tài liệu chống drift | Cập nhật đúng phần lệch trong `.agents/docs/` |
| **`/archify`** | Vẽ sơ đồ hệ thống trực quan | `.agents/docs/architecture-interactive.html` (zoom/search/trace) |
| **`/auxiliary-cli`** | Đẩy task nhỏ lẻ (UI, boilerplate, unit test) | Chạy `opencode` / `kilocode` trên 1–3 file để tiết kiệm quota |
| **`/compact`** | Bàn giao phiên dài / sắp chuyển phiên mới | State Card 25–40 dòng + nhắc dùng `/compact` gốc CLI |

## 3. Lưu ý Tùy Chỉnh Nhanh

- Cập nhật danh sách app, port, lệnh verify hoặc nhánh Git tại `.agents/project.json` — hai hook `guard.js` và `verify-on-stop.js` cùng `subagent-run.mjs --app <name>` sẽ đọc trực tiếp cấu hình này.
- Điều phối multi-agent, Scoped Subagent Context (`--app`, `--no-skills`, `--no-verify`, `--json-schema`) và cổng phản biện độc lập (**Independent Review Gate** với `scripts/review-schema.json`) được quy định tại `.agents/rules/orchestrator.md`.
- Nếu dự án không dùng stack nào (ví dụ không dùng NestJS hay Next.js), `/init-project` sẽ gỡ bỏ rule/skill dư để tránh tốn token ngữ cảnh (luôn giữ lại `AGENTS.md`, `orchestrator.md`, `project-context.md` và `review-schema.json`).
