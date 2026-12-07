import { useEffect, useState } from 'react';
import { Loader2, Palette, Save, Sliders } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { BrandingSettingsTab } from './components/BrandingSettingsTab';
import { OperationsSettingsTab } from './components/OperationsSettingsTab';
import {
  useAdminStoreSettings,
  useUpdateStoreSettings,
} from './hooks/useStoreSettings';
import {
  storeSettingsSchema,
  type StoreSettingsFormValues,
} from './settings.schema';
import { settingsService } from './settings.service';

const INITIAL_VALUES: StoreSettingsFormValues = {
  storeName: 'OmniShop',
  tagline: 'Nền tảng mua sắm trực tuyến',
  logoUrl: '',
  faviconUrl: '',
  primaryColor: '#be1e2d',
  hotline: '1800.6018',
  supportEmail: 'support@omnishop.vn',
  seoTitle: '',
  seoDescription: '',
  freeShippingThreshold: 500000,
  defaultShippingFee: 30000,
  multiBranchEnabled: true,
  defaultBranchId: null,
  enableTradeIn: false,
  enableStudentVerification: false,
  enableFlashSale: true,
  enableChatbot: true,
};

export function SettingsPage() {
  const { data, isLoading } = useAdminStoreSettings();
  const updateMutation = useUpdateStoreSettings();
  const [activeTab, setActiveTab] = useState<'branding' | 'operations'>('branding');
  const [values, setValues] = useState<StoreSettingsFormValues>(INITIAL_VALUES);
  const [uploadingField, setUploadingField] = useState<'logoUrl' | 'faviconUrl' | null>(
    null,
  );

  useEffect(() => {
    if (data) {
      setValues({
        ...INITIAL_VALUES,
        ...data,
      });
    }
  }, [data]);

  const handleChange = <K extends keyof StoreSettingsFormValues>(
    field: K,
    value: StoreSettingsFormValues[K],
  ) => {
    setValues((prev) => ({ ...prev, [field]: value }));
  };

  const handleUpload = async (field: 'logoUrl' | 'faviconUrl', file: File) => {
    try {
      setUploadingField(field);
      const url = await settingsService.uploadImage(file);
      handleChange(field, url);
      toast.success('Tải ảnh lên thành công');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Lỗi tải ảnh');
    } finally {
      setUploadingField(null);
    }
  };

  const handleSave = async () => {
    const parsed = storeSettingsSchema.safeParse(values);
    if (!parsed.success) {
      toast.error(parsed.error.issues[0]?.message || 'Dữ liệu cấu hình không hợp lệ');
      return;
    }

    try {
      await updateMutation.mutateAsync(parsed.data);
      toast.success('Đã lưu cấu hình cửa hàng');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Không thể lưu cấu hình');
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-5xl">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 dark:text-slate-100">
            Cấu hình Cửa hàng (White-Label)
          </h1>
          <p className="text-sm text-slate-500">
            Tùy chỉnh thương hiệu, màu sắc, phí vận chuyển và bật/tắt tính năng theo ngành hàng.
          </p>
        </div>
        <Button
          onClick={() => void handleSave()}
          disabled={updateMutation.isPending}
          className="flex items-center gap-2 cursor-pointer"
        >
          {updateMutation.isPending ? (
            <Loader2 size={16} className="animate-spin" />
          ) : (
            <Save size={16} />
          )}
          Lưu cấu hình
        </Button>
      </div>

      <div className="flex gap-2 border-b border-slate-200 dark:border-slate-800 pb-2">
        <Button
          type="button"
          variant={activeTab === 'branding' ? 'default' : 'ghost'}
          onClick={() => setActiveTab('branding')}
          className="flex items-center gap-2 cursor-pointer"
        >
          <Palette size={16} />
          Thương hiệu & Giao diện
        </Button>
        <Button
          type="button"
          variant={activeTab === 'operations' ? 'default' : 'ghost'}
          onClick={() => setActiveTab('operations')}
          className="flex items-center gap-2 cursor-pointer"
        >
          <Sliders size={16} />
          Tính năng & Vận hành
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">
            {activeTab === 'branding'
              ? 'Nhận diện thương hiệu & SEO'
              : 'Vận chuyển & Feature Flags'}
          </CardTitle>
        </CardHeader>
        <CardContent>
          {activeTab === 'branding' ? (
            <BrandingSettingsTab
              values={values}
              uploadingField={uploadingField}
              onChange={handleChange}
              onUpload={handleUpload}
            />
          ) : (
            <OperationsSettingsTab values={values} onChange={handleChange} />
          )}
        </CardContent>
      </Card>
    </div>
  );
}
