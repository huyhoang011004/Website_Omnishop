import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import type { StoreSettingsFormValues } from '../settings.schema';

interface OperationsSettingsTabProps {
  values: StoreSettingsFormValues;
  onChange: <K extends keyof StoreSettingsFormValues>(
    field: K,
    value: StoreSettingsFormValues[K],
  ) => void;
}

interface FlagItem {
  key:
    | 'multiBranchEnabled'
    | 'enableFlashSale'
    | 'enableStudentVerification'
    | 'enableTradeIn'
    | 'enableChatbot';
  label: string;
  description: string;
}

const FEATURE_FLAGS: FlagItem[] = [
  {
    key: 'multiBranchEnabled',
    label: 'Bật chế độ đa chi nhánh',
    description: 'Cho phép quản lý nhiều chi nhánh, tồn kho theo từng cửa hàng và menu Chi nhánh.',
  },
  {
    key: 'enableFlashSale',
    label: 'Bật Flash Sale',
    description: 'Hiển thị module quản lý Flash Sale trong Admin và block Flash Sale trên Storefront.',
  },
  {
    key: 'enableStudentVerification',
    label: 'Bật xác thực HSSV / Thành viên ưu đãi',
    description: 'Hiển thị chức năng duyệt hồ sơ HSSV và ưu đãi riêng theo nhóm đối tượng.',
  },
  {
    key: 'enableTradeIn',
    label: 'Bật Thu cũ đổi mới (Trade-in)',
    description: 'Bật luồng thu cũ đổi mới (phù hợp ngành hàng điện tử / xe / thiết bị).',
  },
  {
    key: 'enableChatbot',
    label: 'Bật Chatbot tư vấn AI',
    description: 'Hiển thị trợ lý tư vấn sản phẩm trên Storefront.',
  },
];

export function OperationsSettingsTab({
  values,
  onChange,
}: OperationsSettingsTabProps) {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="space-y-2">
          <Label htmlFor="freeShippingThreshold">
            Ngưỡng miễn phí vận chuyển (VNĐ)
          </Label>
          <Input
            id="freeShippingThreshold"
            type="number"
            min={0}
            value={values.freeShippingThreshold}
            onChange={(e) =>
              onChange('freeShippingThreshold', Number(e.target.value) || 0)
            }
          />
          <p className="text-xs text-slate-500">
            Đặt 0 để miễn phí vận chuyển cho mọi đơn hàng.
          </p>
        </div>

        <div className="space-y-2">
          <Label htmlFor="defaultShippingFee">
            Phí vận chuyển mặc định (VNĐ)
          </Label>
          <Input
            id="defaultShippingFee"
            type="number"
            min={0}
            value={values.defaultShippingFee}
            onChange={(e) =>
              onChange('defaultShippingFee', Number(e.target.value) || 0)
            }
          />
        </div>
      </div>

      <div className="border-t border-slate-200 dark:border-slate-800 pt-5 space-y-3">
        <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100">
          Feature Flags theo ngành hàng
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {FEATURE_FLAGS.map((flag) => (
            <label
              key={flag.key}
              className="flex items-start gap-3 p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50 cursor-pointer hover:border-primary/40 transition-colors"
            >
              <input
                type="checkbox"
                checked={values[flag.key]}
                onChange={(e) => onChange(flag.key, e.target.checked)}
                className="mt-1 h-4 w-4 accent-primary cursor-pointer"
              />
              <div className="space-y-0.5">
                <div className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                  {flag.label}
                </div>
                <p className="text-xs text-slate-500">{flag.description}</p>
              </div>
            </label>
          ))}
        </div>
      </div>
    </div>
  );
}
