import type { ChangeEvent } from 'react';
import { Upload } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { resolveImageUrl } from '@/lib/utils';
import type { StoreSettingsFormValues } from '../settings.schema';

interface BrandingSettingsTabProps {
  values: StoreSettingsFormValues;
  uploadingField: 'logoUrl' | 'faviconUrl' | null;
  onChange: <K extends keyof StoreSettingsFormValues>(
    field: K,
    value: StoreSettingsFormValues[K],
  ) => void;
  onUpload: (field: 'logoUrl' | 'faviconUrl', file: File) => Promise<void>;
}

export function BrandingSettingsTab({
  values,
  uploadingField,
  onChange,
  onUpload,
}: BrandingSettingsTabProps) {
  const handleFileChange = (
    field: 'logoUrl' | 'faviconUrl',
    event: ChangeEvent<HTMLInputElement>,
  ) => {
    const file = event.target.files?.[0];
    if (file) {
      void onUpload(field, file);
    }
    event.target.value = '';
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
      <div className="space-y-2">
        <Label htmlFor="storeName">Tên cửa hàng *</Label>
        <Input
          id="storeName"
          value={values.storeName}
          onChange={(e) => onChange('storeName', e.target.value)}
          placeholder="VD: OmniShop"
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="tagline">Tagline / Khẩu hiệu</Label>
        <Input
          id="tagline"
          value={values.tagline}
          onChange={(e) => onChange('tagline', e.target.value)}
          placeholder="VD: Nền tảng mua sắm trực tuyến"
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="logoUrl">Logo cửa hàng</Label>
        <div className="flex gap-2">
          <Input
            id="logoUrl"
            value={values.logoUrl}
            onChange={(e) => onChange('logoUrl', e.target.value)}
            placeholder="URL logo hoặc tải lên từ máy"
          />
          <label className="shrink-0">
            <input
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => handleFileChange('logoUrl', e)}
            />
            <Button
              type="button"
              variant="outline"
              disabled={uploadingField === 'logoUrl'}
              asChild
            >
              <span className="cursor-pointer flex items-center gap-1.5">
                <Upload size={14} />
                {uploadingField === 'logoUrl' ? 'Đang tải...' : 'Tải lên'}
              </span>
            </Button>
          </label>
        </div>
        {values.logoUrl && (
          <img
            src={resolveImageUrl(values.logoUrl)}
            alt="Logo preview"
            className="h-12 w-auto object-contain rounded border border-slate-200 p-1 bg-white"
          />
        )}
      </div>

      <div className="space-y-2">
        <Label htmlFor="faviconUrl">Favicon</Label>
        <div className="flex gap-2">
          <Input
            id="faviconUrl"
            value={values.faviconUrl}
            onChange={(e) => onChange('faviconUrl', e.target.value)}
            placeholder="URL favicon hoặc tải lên"
          />
          <label className="shrink-0">
            <input
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => handleFileChange('faviconUrl', e)}
            />
            <Button
              type="button"
              variant="outline"
              disabled={uploadingField === 'faviconUrl'}
              asChild
            >
              <span className="cursor-pointer flex items-center gap-1.5">
                <Upload size={14} />
                {uploadingField === 'faviconUrl' ? 'Đang tải...' : 'Tải lên'}
              </span>
            </Button>
          </label>
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="primaryColor">Màu chủ đạo (--primary)</Label>
        <div className="flex items-center gap-3">
          <input
            type="color"
            value={values.primaryColor}
            onChange={(e) => onChange('primaryColor', e.target.value)}
            className="h-10 w-12 rounded border border-slate-200 cursor-pointer"
            aria-label="Chọn màu chủ đạo"
          />
          <Input
            id="primaryColor"
            value={values.primaryColor}
            onChange={(e) => onChange('primaryColor', e.target.value)}
            placeholder="#be1e2d"
          />
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="hotline">Hotline hỗ trợ</Label>
        <Input
          id="hotline"
          value={values.hotline}
          onChange={(e) => onChange('hotline', e.target.value)}
          placeholder="1800.6018"
        />
      </div>

      <div className="space-y-2 md:col-span-2">
        <Label htmlFor="supportEmail">Email hỗ trợ</Label>
        <Input
          id="supportEmail"
          type="email"
          value={values.supportEmail}
          onChange={(e) => onChange('supportEmail', e.target.value)}
          placeholder="support@omnishop.vn"
        />
      </div>

      <div className="space-y-2 md:col-span-2">
        <Label htmlFor="seoTitle">SEO Title mặc định</Label>
        <Input
          id="seoTitle"
          value={values.seoTitle}
          onChange={(e) => onChange('seoTitle', e.target.value)}
          placeholder="Tiêu đề SEO trang chủ"
        />
      </div>

      <div className="space-y-2 md:col-span-2">
        <Label htmlFor="seoDescription">SEO Description mặc định</Label>
        <Textarea
          id="seoDescription"
          rows={3}
          value={values.seoDescription}
          onChange={(e) => onChange('seoDescription', e.target.value)}
          placeholder="Mô tả SEO trang chủ"
        />
      </div>
    </div>
  );
}
