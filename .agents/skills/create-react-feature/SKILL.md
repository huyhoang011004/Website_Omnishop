---
name: create-react-feature
description: Tạo tính năng React + Vite SPA chuẩn TanStack Query, Feature-based Colocation, Zod, shadcn/ui và tùy chọn Mobile-First PWA.
---

# Quy Trình Tạo Feature Frontend (React + Vite SPA)

Áp dụng cùng các quy tắc tại `.agents/rules/stack-typescript.md` và `.agents/rules/stack-frontend-web.md` (không lặp lại trong file này).

## 1. Cấu Trúc Thư Mục Feature Chuẩn

Đặt tại `src/features/<feature-name>/` (hoặc `src/features/<group>/<feature-name>/`):

```text
src/features/<feature-name>/
├── <FeatureName>Page.tsx              # Màn hình chính điều phối
├── modals/
│   ├── <FeatureName>Modal.tsx
│   └── <Action>Modal.tsx
├── components/
│   ├── <FeatureName>TableComponent.tsx
│   ├── <FeatureName>CardComponent.tsx
│   └── <FeatureName>FilterComponent.tsx
├── hooks/
│   └── use<FeatureName>.ts            # Chỉ tách khi logic query/mutation/state đủ phức tạp
├── <feature-name>.service.ts          # API client calls (Axios / Fetch wrapper)
├── <feature-name>.types.ts            # Interfaces, DTO types, filter params
├── <feature-name>.schema.ts           # Zod validation schema (nếu có form)
└── index.ts                           # Barrel export công khai của feature
```

## 2. Quy Trình 5 Bước Thực Thi

1. **Types & Zod Schema (`*.types.ts`, `*.schema.ts`):** Khai báo kiểu chặt (thông báo validation tiếng Việt tự nhiên); biến môi trường client Vite dùng tiền tố `VITE_*`.
2. **API Service (`*.service.ts`):** Gom endpoints qua HTTP client dùng chung (`@/lib/api`).
3. **Custom Hook (`hooks/use*.ts`):** Bọc `useQuery`, `useMutation`, `invalidateQueries` và xử lý lỗi từ `err: unknown`.
4. **UI (`components/`, `modals/`, `*Page.tsx`):** Nếu là app di động/PWA, giữ input `text-base md:text-sm` chống auto-zoom iOS và touch target $\ge 44\times44\text{px}$.
5. **Routing & Docs:** Đăng ký route tại router chính của app (`src/app/router.tsx` hoặc tương đương) và cập nhật `.agents/docs/CODEBASE_ATLAS.md`.

## 3. Checklist Kiểm Định

- [ ] Giao tiếp giữa các feature đi qua `index.ts`, không circular import.
- [ ] Tuân thủ `stack-frontend-web.md` (TanStack Query, Loading/Empty/Error, mobile responsive).
- [ ] Chạy `lint`, `tsc --noEmit`, `test`, `build` pass theo `.agents/project.json`.
