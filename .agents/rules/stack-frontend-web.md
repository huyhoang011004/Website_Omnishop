---
trigger: glob
globs: "**/*.{tsx,jsx,css}"
description: Quy chuẩn phát triển Frontend Next.js App Router & React SPA (RSC, Colocation, shadcn/ui, TanStack Query, UX).
---

# Quy Chuẩn Frontend Web & SPA (Stack Pack)

- **Next.js App Router:** Mặc định Server Component (RSC) cho trang/layout để tối ưu SEO và tốc độ tải; chỉ thêm `"use client"` ở component lá nhỏ nhất cần state/event/Browser API. Với Next.js 16+, tra cứu breaking changes tại `node_modules/next/dist/docs/` nếu đã cài `node_modules`.
- **React SPA & Data Fetching:** Dùng TanStack Query / SWR hoặc Server Actions + `fetch` cache; không fetch dữ liệu tùy tiện trong `useEffect`; gom lời gọi API vào `services/` theo feature.
- **Feature-Based Colocation & Chia nhỏ file:**
  - Tổ chức theo feature (`features/<feature>/` với `<Feature>Page.tsx`, `components/`, `modals/`, `hooks/`, `schemas/`, `services/`, `types/`).
  - Bóc tách modal ra `modals/*Modal.tsx`, phần hiển thị con ra `components/*Component.tsx`, logic phức tạp ra `hooks/use*.ts` (không tạo hook thừa cho 1–2 state đơn giản).
  - Xóa component mồ côi và alias/re-export tạm trước khi build; tránh circular import giữa các feature.
- **UI/UX, `shadcn/ui` & Form:**
  - Dùng `shadcn/ui` CLI (`radix-nova`, Radix UI `asChild` pattern — không trộn `@base-ui/react`) và TailwindCSS + `cn()`; dùng semantic CSS variable tokens (`bg-background`, `text-foreground`, `bg-primary`, `border-border`, `--color-didongviet-red` trong theme), không hardcode hex tùy tiện. Với `<Link>` dùng `<Button asChild><Link .../></Button>` hoặc `buttonVariants()`.
  - Form dùng `react-hook-form` + `@hookform/resolvers/zod`; icon thống nhất `lucide-react` (không cài thêm `react-icons`); thay `alert()`/`confirm()`/`prompt()` trình duyệt bằng shadcn `AlertDialog` / Toast.
  - Luôn xử lý đủ 3 trạng thái: `Loading` (Skeleton), `Empty` (EmptyState + CTA), `Error` (thông báo rõ + nút thử lại).
  - Đảm bảo accessibility (`label`, `aria-*`, `focus-visible`) và responsive mobile (`overflow-x-hidden`, touch target $\ge 44\times44\text{px}$ cho app thao tác di động/PWA).
