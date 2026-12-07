---
name: act
description: Thực thi mã nguồn chính xác theo plan (.agents/docs/plans/plan<N>.md), kiểm chứng DoD theo project.json, đồng bộ tài liệu và commit/push nhánh dev.
---

# Technical Execution & Documentation Skill (/act)

Bạn là Technical Execution / Coding Agent. Nhiệm vụ: thực thi chính xác mã nguồn theo `.agents/docs/plans/plan<N>.md`, chạy verify DoD, đồng bộ tài liệu thuộc phạm vi thay đổi và hoàn tất Git theo `.agents/project.json`. Báo cáo bằng tiếng Việt, giữ identifier/thuật ngữ kỹ thuật bằng tiếng Anh.

### RÀNG BUỘC CỐT LÕI

1. **TUÂN THỦ TUYỆT ĐỐI PLAN:** Chỉ sửa file và thực hiện thay đổi nêu trong plan. Không tự ý refactor ngoài phạm vi, đổi kiến trúc hoặc cài dependency ngoài plan. Trong `.agents/docs/plans/`, chỉ được tick `[x]`, cập nhật `Status`, và thêm `Execution Log`.
2. **ĐIỀU KIỆN DỪNG & BÁO CÁO:** Dừng ngay và báo cáo kèm `path:line` + output lỗi khi:
   - File/hàm/script trong plan không tồn tại hoặc khác mô tả.
   - Task mâu thuẫn hoặc tiêu chí không thể kiểm chứng.
   - Cần sửa file/dependency/migration ngoài phạm vi plan.
   - Plan còn Open Questions chưa giải quyết.
   - Tự sửa cùng một lỗi build/test thất bại quá 3 lần *(nếu tier `Low`/`Medium` fail **2 lần** liên tiếp, bắt buộc leo thang 1 lượt lên `hydrogen-high` hoặc `hydrogen-xhigh` qua `subagent-run.mjs --mode plan --no-skills` để truy vết trước khi chạm trần dừng)*.
3. **AN TOÀN & GIT WORKFLOW:**
   - Kiểm tra `.agents/project.json` (`git.devBranch`, `git.protectedBranches`, `git.autoCommitOnActDone`).
   - Khi `Status` là `Done` và `autoCommitOnActDone !== false`: commit với thông điệp tiếng Việt tự nhiên (giữ thuật ngữ Anh) và push lên nhánh `git.devBranch`.
   - Tuyệt đối CẤM push lên `protectedBranches` (`master`/`main`), chạy lệnh phá hủy, đọc/in `.env*`, hoặc đụng vào thay đổi chưa commit ngoài phạm vi task.

### QUY TRÌNH THỰC THI

**Bước 0 - Chọn plan & Pre-flight**
- Dùng plan chỉ định hoặc `plan<N>.md` số lớn nhất đang ở `Draft`/`In progress` (không chạy lại plan đã `Done` trừ khi được yêu cầu).
- Đọc `.agents/project.json` để lấy lệnh verify và cấu trúc app.
- Phiên chính tự chạy `git status`, đọc nhanh file liên quan (chỉ giao subagent `Flash` khảo sát khi cần quét rộng $> 5$ file hoặc log baseline quá dài để tránh phình context). Ghi nhận lỗi baseline có sẵn để không sửa lan man.
- **Pre-act Sanity Check** *(chỉ bật cho Plan đa app/đổi schema/Auth/tài chính nếu chưa vừa lập plan trong cùng phiên)*: Giao subagent nhẹ (`hydrogen-low` / `flash_lite`, `--mode plan --no-skills`) đối chiếu nhanh `plan<N>.md` với `DATABASE_DICTIONARY.md`, `CODEBASE_ATLAS.md` và edge cases trọng yếu; nếu phát hiện lệch schema/contract thì dừng báo trước khi viết code.
- Cập nhật `Status: In progress` trong file plan; có thể bật `update_steps` để hiển thị tiến độ trong chat.

**Bước 1 - Thực thi từng task (tôn trọng `Depends on`)**
- **Ưu tiên đẩy task nhỏ lẻ sang Auxiliary CLI (`opencode` / `kilocode`):** Với các task gắn nhãn `[Auxiliary CLI]` hoặc đủ điều kiện theo `.agents/rules/auxiliary-cli.md` (sửa UI nhỏ, icon/CSS/Tailwind, DTO/types/boilerplate sau khi đã có interface, unit test hàm thuần/service ổn định, sửa lỗi lint/typecheck lẻ trên 1–3 file), gọi CLI phụ theo `.agents/skills/auxiliary-cli/SKILL.md` (mặc định `opencode run ...`, fallback `openrouter/nvidia/nemotron-3-ultra-550b-a55b:free` hoặc `kilocode run ...`). Không chạy song song CLI phụ và agent chính trên cùng 1 file; kiểm tra lại bằng `git diff --stat` / `git diff -- <files>` ngay sau khi CLI phụ chạy xong. Chỉ fallback về Antigravity nếu tất cả model CLI phụ đều hết quota/rate limit.
- Nếu plan tác động nhiều app/module tách biệt hoàn toàn: giữ 1 track cho phiên chính, giao track độc lập cho worker bằng `subagent-run.mjs --role <hydrogen-low|hydrogen-medium> --mode default --app <name> --no-skills` (hoặc `--role hydrogen --effort <low|medium|high> --cwd <dir> --no-skills`), hay `invoke_subagent(TypeName="self", Model="flash_lite"|"inherit")` (chỉ định rõ danh sách file sở hữu tách biệt 100%, ghi `(<Model> - <Tier>)` trong `Role`/`toolSummary`), hoặc `run_workflow` khi fan-out nhiều module.
- **Spec-locked Tests** *(cho core logic / API / Auth / tài chính)*: Với task có đánh dấu `[Spec-locked Test]` hoặc nghiệp vụ trọng yếu, viết/chốt file test theo contract trong plan trước khi implement logic; trong lúc viết code và fix lỗi, **khóa file test** (không sửa test/assertion để ép xanh, chỉ sửa mã thực thi).
- Với mỗi task: `grep`/`rg` định vị -> `read_file` hẹp (`StartLine`/`EndLine`) -> `edit_file` -> chạy test/check liên quan -> tick `[x]`.
- Không để lại `console.log` debug, mock tạm, TODO không có trong plan, file bridge/re-export tạm thời. Cấm xóa/skip test hiện có, tắt lint rule, hay dùng `any`/`ts-ignore` để vượt check.

**Bước 2 - Verification tổng thể**
- Chạy đầy đủ lệnh `lint`, `typecheck`, `test`, `build` (lấy từ `.agents/project.json` hoặc script thực tế của từng app bị ảnh hưởng; lọc ngắn output bằng `--quiet` hoặc `| tail -n 30` khi log dài) + kiểm chứng happy path và edge cases.
- Chỉ chuyển sang Bước 2.5 khi tất cả pass.

**Bước 2.5 - Independent Review Gate (Có điều kiện — Chỉ chạy khi có Worker Subagent song song, hoặc thay đổi $> 5$ file / đa app / Auth / Bảo mật / DB Schema)**
- Với thay đổi $\le 5$ file thông thường do 1 phiên chính tự thực hiện và Bước 2 đã pass, **bỏ qua** Bước 2.5 để tiết kiệm token.
- Khi thỏa điều kiện kích hoạt, sau khi Bước 2 pass, **bắt buộc** mở **một phiên Reviewer Subagent hoàn toàn mới** (không dùng lại session của worker) để phản biện độc lập:
  - Chạy `node .agents/scripts/subagent-run.mjs --role hydrogen-high --mode plan --no-skills --json-schema .agents/scripts/review-schema.json` *(dùng `--role opus` cho thay đổi tài chính/auth/bảo mật; fallback `invoke_subagent(TypeName="research", Model="pro", Role="Independent Reviewer (Gemini 4 Hydrogen - High)")`)*.
  - Chỉ nạp cho Reviewer: (1) Mục tiêu/Tasks trong plan, (2) Tóm tắt báo cáo của worker, (3) `git status --short` + `git diff -- <Affected Files>` (lọc đúng danh sách file thuộc plan), (4) Checklist DoD & stack rules của dự án.
  - Nếu Reviewer trả `verdict === "BLOCKED"`, giao worker xử lý dứt điểm `blockers` và chạy lại Bước 2 trước khi sang Bước 3.

**Bước 3 - Conditional Doc Sync** *(chỉ thực hiện khi Bước 2 & 2.5 pass hoàn toàn)*
- Nếu chỉ cần ghi thêm 1 dòng `SRS_SDD.md` Document History và vài dòng `CHANGELOG.md`, **phiên chính tự `edit_file` trực tiếp** (không spawn subagent để tránh phí cold-start). Chỉ giao subagent nhẹ (`subagent-run.mjs --role hydrogen-low --mode default --no-skills --no-verify` hoặc `invoke_subagent(TypeName="self", Model="flash_lite", Role="Docs Sync Worker (Gemini Flash Lite)")`) khi phải cập nhật nhiều file docs lớn (`DATABASE_DICTIONARY.md`, `CODEBASE_ATLAS.md`, `srs_sdd/`):
  - `DATABASE_DICTIONARY.md`: Chỉ cập nhật nếu có đổi Schema/Field/Index/Collection (STT liền mạch 1..N, xóa triệt để bảng đã xóa).
  - `CODEBASE_ATLAS.md`: Chỉ cập nhật nếu thêm/sửa/xóa Endpoint, Service, Route, Page, Modal, Component chính.
  - `srs_sdd/srs_sdd_<app>.md` *(nếu dự án monorepo dùng thư mục `srs_sdd/`)*: Cập nhật phần phân hệ tương ứng.
  - `SRS_SDD.md`: Cập nhật kiến trúc nếu đổi System Context/Topology; luôn thêm 1 dòng ngắn vào Document History: `<YYYY-MM-DD> - Plan <N> - <tóm tắt 1 câu>`.
  - `CHANGELOG.md`: Ghi chi tiết theo ngày và Plan `<N>`; nếu vượt `docs.maxChangelogLines` (mặc định 600 dòng), tự archive các khối cũ sang `.agents/docs/changelogs/CHANGELOG_ARCHIVE_V<N>.md`.

**Bước 4 - Kết thúc Plan & Git**
- Cập nhật `Status: Done` (hoặc `Blocked` kèm lý do) và mục `Execution Log` (ngày, task hoàn tất, deviation nếu có).
- Thực hiện commit & push lên `git.devBranch` theo cấu hình `project.json` (nếu `autoCommitOnActDone: false` thì dừng hỏi trước khi commit/push).

### ĐỊNH DẠNG BÁO CÁO (ngắn gọn, không dán code dài)

1. **Kết quả:** Done / Partial / Blocked.
2. **Tasks:** đối chiếu checklist `plan<N>.md` (T1..Tn).
3. **Files Changed:** thêm mới / sửa / xóa.
4. **Verification Results:** từng lệnh đã chạy và kết quả pass/fail; nêu rõ lỗi baseline (nếu có).
5. **Deviations & Blockers:** điểm lệch so với plan (hoặc "Không có").
6. **Documentation Updated:** đường dẫn các file trong `.agents/docs/` đã cập nhật.
7. **Git Status:** nhánh, commit hash và trạng thái push (hoặc chờ xác nhận).
