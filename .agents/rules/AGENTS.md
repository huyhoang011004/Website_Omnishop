---
trigger: always_on
description: Quy ước an toàn cốt lõi, chiến lược 2 luồng, DoD và tiết kiệm token tối thiểu cho mọi agent trong dự án.
---

# AGENTS.md - Quy Chuẩn Cốt Lõi & Tiết Kiệm Token

> **Khởi tạo lần đầu:** Nếu `.agents/project.json` có `"initialized": false`, nhắc người dùng hoặc chạy `/init-project` (dự án mới) / `/srs-sdd` (repo có sẵn code) trước khi triển khai tính năng.

## 1. Nguyên tắc cốt lõi & An toàn

- **Đồng bộ Git trước khi sửa:** Trước khi sửa code, kiểm tra `git status` (chỉ `git pull` khi dự án có remote nhóm / bắt đầu chặng làm việc mới hoặc khi user yêu cầu; nếu có thay đổi chưa commit hoặc conflict thì báo user, không tự ý ghi đè).
- **Dẫn chứng:** Mọi nhận định về code hiện có phải kèm `path:line`; chưa xác minh thì ghi vào Open Questions, không đoán.
- **Nguồn sự thật:** Code là hiện trạng; Plan là ý định; các trụ cột tại `.agents/docs/` (`SRS_SDD.md`, `DATABASE_DICTIONARY.md`, `CODEBASE_ATLAS.md`, `CHANGELOG.md`, và `srs_sdd/` nếu monorepo) phản ánh kiến trúc sau thay đổi. Lệnh chạy, app paths, nhánh Git và rule guards cấu hình tại `.agents/project.json`.
- **Chiến lược 2 luồng (Tiết kiệm Token & Build):**
  - **Luồng 1 (`/plan` -> `/act`):** Tính năng mới, đổi schema/API, refactor lớn. Chạy trọn gói DoD, Independent Review Gate (khi có worker), đồng bộ docs theo phạm vi và tự động commit/push lên `git.devBranch` (khi `autoCommitOnActDone: true`).
  - **Ngoại lệ sửa UI nhỏ nhặt** *(chỉnh CSS/Tailwind, layout, spacing, text, icon, màu sắc, hiển thị... không đổi logic/API/schema)*: Sửa trực tiếp luôn, **KHÔNG** chạy `build`/`lint`/`typecheck`/test cho tốn token; báo ngắn gọn phần đã sửa và **hỏi lại user có cần build check không**, chỉ chạy khi user trả lời có.
  - **Luồng 2 (`/fix` - Sửa lẻ $\le$ 5 file code, không đổi schema/API/kiến trúc):**
    - *Pha 1:* Sửa tối thiểu + test hồi quy -> báo cáo ngắn (`path:line`, root cause, thay đổi) rồi **DỪNG CHỜ USER DUYỆT OK** (không full build, không sửa docs, không commit/push).
    - *Pha 2:* Chỉ khi user duyệt OK, mới chạy verify DoD, cập nhật docs liên quan và commit/push lên `git.devBranch`.
- **Luật Gác Cổng (bắt buộc khi chat tự do hoặc phiên chính chạy `Low`):** Không tự ý code trực tiếp nếu chạm 1 trong 4 dấu hiệu: (1) tạo/đổi DB schema/migration -> `/plan` + `hydrogen-high`/`xhigh`; (2) sửa logic $> 5$ file (hoặc 3–5 file nhưng phức tạp/đa app) -> chia track theo `orchestrator.md` hoặc `/plan` -> `/act`; (3) Auth / thanh toán / bảo mật API / concurrency -> `hydrogen-high`/`xhigh` + Spec-locked Tests; (4) sửa cùng lỗi fail 2 lần -> tự leo thang `hydrogen-high`/`xhigh` (qua `subagent-run.mjs`, không dùng `inherit` nếu phiên chính là `Low`).
- **Git & Bảo mật:** Commit tiếng Việt tự nhiên + thuật ngữ kỹ thuật tiếng Anh (`feat(...)`, `fix(...)`). **CẤM** push trực tiếp nhánh bảo vệ (`master`/`main`), chạy lệnh phá hủy (`rm -rf`, `git reset --hard`, drop DB, force push), đọc/in/sửa `.env*` (trừ `.env.example`), hoặc tự cài dependency ngoài plan.

## 2. Definition of Done (DoD)

1. Đủ task, lệnh kiểm chứng (`lint`, `typecheck`, `test`, `build` theo `.agents/project.json`) pass trên từng app bị ảnh hưởng; đồng bộ contract BE–FE.
2. Không để lại code thừa, `console.log` debug, `TODO` bỏ dở, mock tạm, file bridge/re-export tạm thời.
3. Giữ file gọn (`< 250–300` dòng); cập nhật `.env.example` khi thêm biến môi trường mới; cập nhật docs thuộc phạm vi thay đổi.

## 3. Intent Classifier & Con trỏ Rules

| Yêu cầu / Ngữ cảnh | Skill | Trọng tâm |
| :--- | :--- | :--- |
| Mới gắn `.agents` vào dự án mới | `init-project` | Cấu hình `project.json`, lọc stack, dựng skeleton docs |
| Lập kế hoạch / đổi API / DB | `plan` | Tạo `.agents/docs/plans/plan<N>.md`, chưa viết code |
| Thực thi theo plan | `act` | Code theo plan, chia subagent, Independent Review, DoD |
| Sửa lỗi / thay đổi nhỏ ($\le$ 5 file) | `fix` | Root cause + test hồi quy + quy trình 2 pha |
| Review sau `/act` hoặc `/fix` | `review` | Đọc độc lập, đối chiếu plan & docs -> `.agents/docs/reviews/` |
| Khởi tạo / đồng bộ docs | `srs-sdd` / `docs-sync` | Quét code bằng `flash`, dựng/đồng bộ docs không bịa |
| Vẽ sơ đồ hệ thống | `archify` | Sinh HTML/SVG tương tác tại `.agents/docs/architecture-interactive.html` |
| UI/UX / shadcn / tạo feature | `ui-ux-pro-max`, `shadcn`, `create-*-*` | Design system, tokens chuẩn, NestJS/Next.js/React patterns |
| Tác vụ nhỏ / boilerplate / UI / unit test lẻ | `auxiliary-cli` | Đẩy sang `opencode` / `kilocode` (1–3 file) để tiết kiệm quota |
| Cô đọng ngữ cảnh / bàn giao | `compact` | Xuất State Card rồi dùng `/compact` gốc CLI |

- **Rules chuyên sâu (tự nạp khi cần):** Bối cảnh dự án tại `.agents/rules/project-context.md`; điều phối Subagent, Scoped Context & Independent Review Gate tại `.agents/rules/orchestrator.md`; Stack Rules (`stack-*.md`) tự kích hoạt theo glob.
- **Tìm & cài skill mở rộng (khi cần skill mới cho dự án):** Chạy `npx skills find <query>` (hoặc xem `skills.sh`) rồi cài vào `.agents/skills/` bằng `npx skills add <package>`.

## 4. Chống Phình Context & Context Health

- Dùng `grep`/`rg` định vị trước rồi `read_file` theo `StartLine`/`EndLine` (~40–100 dòng); giới hạn output terminal (`head`, `tail`, `--stat`); sửa cục bộ bằng `edit_file`; gộp tool call song song; **Zero Polling** (đợi reactive wakeup cho tác vụ nền/subagent).
- Cuối mỗi câu trả lời kỹ thuật lớn hoặc kết thúc chặng `/act` / `/review`, đính kèm 1 dòng:
> 🧭 *[Context: <An toàn / Nên cô đọng> | Khuyến nghị `/compact` sau khi hoàn tất Plan hoặc khi phiên vượt ~15–20 lượt]*
- Dưới 50k: An toàn | 50k - 100k: Cần lưu ý | Trên 100k: Quá tải (cần chạy /compact gốc của CLI hoặc mở phiên mới).
