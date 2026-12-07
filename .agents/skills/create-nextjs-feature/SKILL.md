---
name: create-nextjs-feature
description: Tạo tính năng Next.js App Router chuẩn Server Components (RSC), SEO Metadata, Feature-based Colocation, shadcn/ui và Zod.
---

# Quy Trình Tạo Feature Frontend (Next.js App Router)

Áp dụng cùng các quy tắc tại `.agents/rules/stack-typescript.md` và `.agents/rules/stack-frontend-web.md` (không lặp lại trong file này).

## 1. Cấu Trúc Thư Mục Feature Chuẩn

```text
src/features/<feature-name>/
├── <FeatureName>Page.tsx               # View chính điều phối layout (ưu tiên RSC)
├── modals/                             # Các Dialog / Modal ("use client")
│   └── <Action>Modal.tsx
├── components/                         # Sub-components (Server hoặc Client lá)
│   ├── <FeatureName>CardComponent.tsx
│   ├── <FeatureName>FormComponent.tsx
│   └── <FeatureName>SkeletonComponent.tsx
├── actions/                            # Server Actions ("use server") xử lý mutation + revalidate
│   └── <feature-name>.actions.ts
├── hooks/                              # Custom Hooks ("use client") quản lý state/form phức tạp
│   └── use-<feature-name>.ts
├── schemas/                            # Zod schemas validation
│   └── <feature-name>.schema.ts
├── types/                              # TypeScript interfaces/types
│   └── <feature-name>.types.ts
└── services/                           # Fetcher đọc dữ liệu (Next fetch cache / API client)
    └── <feature-name>.service.ts
```

## 2. Quy Trình 5 Bước Thực Thi

1. **Types & Zod Schemas:** Khai báo tại `types/` và `schemas/` (thông báo lỗi Zod bằng tiếng Việt tự nhiên).
2. **Data Fetcher / Server Actions:**
   - Query từ Server Component dùng `services/` với `next: { revalidate, tags }` (hoặc `cache: 'no-store'` cho dữ liệu realtime/auth).
   - Mutation dùng Server Action (`"use server"`), validate lại input bằng Zod rồi gọi `revalidatePath` / `revalidateTag`.
3. **Custom Hook (`hooks/`):** Chỉ tách khi state/form phức tạp (bọc `useForm` + `zodResolver` + toast).
4. **UI Components (`components/`, `modals/`):** Giữ Server Component ở ngoài, chỉ đặt `"use client"` tại component lá cần tương tác.
5. **App Router & SEO Metadata:** Gắn vào `src/app/.../page.tsx` kèm `generateMetadata` cho trang public, bọc khối async động bằng `<Suspense fallback={<...Skeleton />}>`, và cập nhật `.agents/docs/CODEBASE_ATLAS.md`.

## 3. Checklist Kiểm Định

- [ ] Trang public giữ là Server Component; `"use client"` đặt đúng tại component lá.
- [ ] Có `<Suspense>` + Skeleton, Empty/Error state và Metadata SEO (nếu public).
- [ ] Tuân thủ `stack-frontend-web.md` và chạy `lint`, `tsc --noEmit`, `test`, `build` pass theo `.agents/project.json`.
