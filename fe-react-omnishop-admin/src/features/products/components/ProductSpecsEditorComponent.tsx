import { useEffect } from 'react';
import { ListChecks, Plus, Trash2 } from 'lucide-react';
import { useFieldArray, type UseFormReturn } from 'react-hook-form';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import type { ProductFormValues } from '../product.schema';

interface ProductSpecsEditorComponentProps {
  form: UseFormReturn<ProductFormValues>;
  specTemplates?: string[];
}

export function ProductSpecsEditorComponent({
  form,
  specTemplates,
}: ProductSpecsEditorComponentProps) {
  const { fields, append, remove, replace } = useFieldArray({
    control: form.control,
    name: 'specs',
  });

  useEffect(() => {
    if (!specTemplates || specTemplates.length === 0) return;
    const current = form.getValues('specs') ?? [];
    if (current.length === 0 || current.every((item) => !item.value?.trim())) {
      replace(specTemplates.map((label) => ({ label, value: '' })));
    }
  }, [specTemplates, form, replace]);

  const handleApplyTemplates = () => {
    if (!specTemplates || specTemplates.length === 0) return;
    const current = form.getValues('specs') ?? [];
    const existingLabels = new Set(current.map((item) => item.label.trim().toLowerCase()));
    const missing = specTemplates
      .filter((tpl) => !existingLabels.has(tpl.trim().toLowerCase()))
      .map((label) => ({ label, value: '' }));
    if (missing.length > 0) {
      replace([...current, ...missing]);
    }
  };

  return (
    <div className="space-y-3 bg-slate-50 p-4 rounded-xl border border-slate-100">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <span className="text-xs font-black text-slate-700 uppercase flex items-center gap-1.5">
          <ListChecks size={14} className="text-didongviet-red" />
          Thông số kỹ thuật / Thuộc tính ({fields.length})
        </span>
        <div className="flex items-center gap-2">
          {specTemplates && specTemplates.length > 0 && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="text-xs cursor-pointer"
              onClick={handleApplyTemplates}
            >
              Áp dụng mẫu danh mục
            </Button>
          )}
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="text-xs text-didongviet-red font-bold cursor-pointer"
            onClick={() => append({ label: '', value: '' })}
          >
            <Plus size={14} className="mr-1" />
            Thêm thông số
          </Button>
        </div>
      </div>

      {fields.length === 0 ? (
        <p className="text-xs text-slate-400">
          Chưa có thông số. Chọn danh mục có mẫu sẵn hoặc nhấn &quot;Thêm thông số&quot;.
        </p>
      ) : (
        <div className="space-y-2">
          {fields.map((field, idx) => (
            <div key={field.id} className="flex items-center gap-2">
              <Input
                {...form.register(`specs.${idx}.label`)}
                placeholder="Tên thông số (VD: Chất liệu)"
                className="h-8 text-xs flex-1 bg-white"
              />
              <Input
                {...form.register(`specs.${idx}.value`)}
                placeholder="Giá trị (VD: 100% Cotton)"
                className="h-8 text-xs flex-1 bg-white"
              />
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="h-8 w-8 text-red-500 shrink-0"
                onClick={() => remove(idx)}
                aria-label="Xóa thông số"
              >
                <Trash2 size={14} />
              </Button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
