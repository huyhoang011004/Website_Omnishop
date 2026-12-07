import { Edit2, Plus, Trash2 } from 'lucide-react';
import { resolveImageUrl } from '@/lib/utils';
import type { Banner, BannerPosition } from '../banner.types';

interface BannerSectionGridComponentProps {
  banners: Banner[];
  onAdd: (position: BannerPosition) => void;
  onEdit: (banner: Banner) => void;
  onDelete: (banner: Banner) => void;
}

interface VisualBannerItemProps {
  banner: Banner;
  className?: string;
  onEdit: (banner: Banner) => void;
  onDelete: (banner: Banner) => void;
}

function VisualBannerItem({
  banner,
  className = '',
  onEdit,
  onDelete,
}: VisualBannerItemProps) {
  return (
    <div
      className={`relative group rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 flex items-center justify-center ${className}`}
    >
      {banner.imageUrl ? (
        <img
          src={resolveImageUrl(banner.imageUrl)}
          alt={banner.title}
          className="w-full h-full object-cover"
        />
      ) : (
        <span className="text-[10px] font-bold text-slate-400 p-2 text-center">
          {banner.title || '(Chưa có tiêu đề)'}
        </span>
      )}

      <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-3">
        <button
          type="button"
          onClick={() => onEdit(banner)}
          className="p-2 bg-white text-slate-800 rounded-full hover:bg-slate-200 transition cursor-pointer"
          title="Sửa banner"
        >
          <Edit2 size={16} />
        </button>
        <button
          type="button"
          onClick={() => onDelete(banner)}
          className="p-2 bg-red-500 text-white rounded-full hover:bg-red-600 transition cursor-pointer"
          title="Xóa banner"
        >
          <Trash2 size={16} />
        </button>
      </div>

      <div className="absolute bottom-2 right-2 bg-black/50 text-white text-[10px] px-2 py-0.5 rounded backdrop-blur-sm truncate max-w-[80%] opacity-0 group-hover:opacity-100">
        {banner.link}
      </div>
    </div>
  );
}

interface AddBannerPlaceholderProps {
  position: BannerPosition;
  className?: string;
  onAdd: (position: BannerPosition) => void;
}

function AddBannerPlaceholder({
  position,
  className = '',
  onAdd,
}: AddBannerPlaceholderProps) {
  return (
    <button
      type="button"
      onClick={() => onAdd(position)}
      className={`border-2 border-dashed border-slate-300 dark:border-slate-700 hover:border-didongviet-red hover:bg-red-50/50 dark:hover:bg-red-950/20 rounded-xl flex flex-col items-center justify-center text-slate-400 hover:text-didongviet-red transition-all gap-2 min-h-[80px] w-full h-full cursor-pointer ${className}`}
    >
      <Plus size={24} />
      <span className="text-[10px] sm:text-xs font-bold px-2 text-center">
        Thêm Banner
      </span>
    </button>
  );
}

function SectionHeading({ colorClass, title }: { colorClass: string; title: string }) {
  return (
    <h2 className="text-sm font-black uppercase text-slate-700 dark:text-slate-200 mb-4 tracking-tight flex items-center gap-2">
      <span className={`w-2 h-2 rounded-full ${colorClass}`} />
      {title}
    </h2>
  );
}

export function BannerSectionGridComponent({
  banners,
  onAdd,
  onEdit,
  onDelete,
}: BannerSectionGridComponentProps) {
  const byPos = (pos: BannerPosition) => banners.filter((b) => b.position === pos);
  const gridBanners = byPos('grid');

  return (
    <div className="space-y-12 bg-slate-100/50 dark:bg-slate-900/40 p-6 rounded-3xl border border-slate-200 dark:border-slate-800">
      <section>
        <SectionHeading colorClass="bg-didongviet-red" title="Banner Cuộn (Chính) & Cột Phải" />
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {(['carousel', 'right'] as const).map((pos) => (
            <div
              key={pos}
              className={`${pos === 'carousel' ? 'lg:col-span-2 ' : ''}bg-white dark:bg-slate-900 p-3 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-800`}
            >
              <div className="text-[10px] font-bold text-slate-400 uppercase mb-2">
                Vị trí: {pos}
              </div>
              <div className="grid grid-cols-2 gap-3">
                {byPos(pos).map((banner) => (
                  <VisualBannerItem
                    key={banner._id}
                    banner={banner}
                    className="aspect-[21/9]"
                    onEdit={onEdit}
                    onDelete={onDelete}
                  />
                ))}
                <AddBannerPlaceholder position={pos} className="aspect-[21/9]" onAdd={onAdd} />
              </div>
            </div>
          ))}
        </div>
      </section>

      <section>
        <SectionHeading colorClass="bg-blue-500" title="Lưới 4 Banner Đặc Quyền" />
        <div className="bg-white dark:bg-slate-900 p-3 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-800">
          <div className="text-[10px] font-bold text-slate-400 uppercase mb-2">
            Vị trí: grid (Tối đa 4)
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 h-[150px]">
            {gridBanners.map((banner) => (
              <VisualBannerItem key={banner._id} banner={banner} className="h-full" onEdit={onEdit} onDelete={onDelete} />
            ))}
            {gridBanners.length < 4 && <AddBannerPlaceholder position="grid" onAdd={onAdd} />}
          </div>
        </div>
      </section>

      <section>
        <SectionHeading colorClass="bg-emerald-500" title="Banner Ngang Dài" />
        <div className="bg-white dark:bg-slate-900 p-3 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-800">
          <div className="text-[10px] font-bold text-slate-400 uppercase mb-2">Vị trí: horizontal</div>
          <div className="flex flex-col gap-3">
            {byPos('horizontal').map((banner) => (
              <VisualBannerItem key={banner._id} banner={banner} className="w-full h-[120px]" onEdit={onEdit} onDelete={onDelete} />
            ))}
            <AddBannerPlaceholder position="horizontal" className="w-full h-[120px]" onAdd={onAdd} />
          </div>
        </div>
      </section>

      <section>
        <SectionHeading colorClass="bg-purple-500" title="Thư viện ảnh Khách hàng" />
        <div className="bg-white dark:bg-slate-900 p-3 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-800">
          <div className="text-[10px] font-bold text-slate-400 uppercase mb-2">Vị trí: customer_gallery</div>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3 h-[120px]">
            {byPos('customer_gallery').map((banner) => (
              <VisualBannerItem key={banner._id} banner={banner} className="h-full" onEdit={onEdit} onDelete={onDelete} />
            ))}
            <AddBannerPlaceholder position="customer_gallery" onAdd={onAdd} />
          </div>
        </div>
      </section>

      <section>
        <SectionHeading colorClass="bg-amber-500" title="Logo Đối tác Thương hiệu" />
        <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-800">
          <div className="text-[10px] font-bold text-slate-400 uppercase mb-3">Vị trí: partner_logos</div>
          <div className="flex flex-wrap gap-3">
            {byPos('partner_logos').map((banner) => (
              <div key={banner._id} className="w-28 h-12">
                <VisualBannerItem banner={banner} className="h-full w-full px-2 py-1 bg-white border-dashed" onEdit={onEdit} onDelete={onDelete} />
              </div>
            ))}
            <div className="w-32 h-12">
              <AddBannerPlaceholder position="partner_logos" className="h-full min-h-0 flex-row gap-1 py-1" onAdd={onAdd} />
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
