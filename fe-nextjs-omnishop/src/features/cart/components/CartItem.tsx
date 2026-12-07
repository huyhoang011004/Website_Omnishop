'use client';

import { useState, useEffect } from 'react';
import { Minus, Plus, Trash2, ChevronDown, AlertTriangle } from 'lucide-react';
import toast from 'react-hot-toast';
import type { CartItem as CartItemType } from '@/features/cart/hooks/useCartStore';
import { formatVariantLabel } from '@/features/products/utils/variant-attributes';
import CartVariantSelectorPopover, { type CartVariantOption } from './CartVariantSelectorPopover';

const API_URL = (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000') + '/api/v1';

interface CartItemProps {
  item: CartItemType;
  selected: boolean;
  onUpdateQty: (productId: string, variantId: string, qty: number) => void;
  onRemove: (productId: string, variantId: string) => void;
  onToggleSelect: (productId: string, variantId: string) => void;
  onChangeVariant: (productId: string, oldVariantId: string, newVariantId: string, qty: number) => void;
}

const formatVND = (num: number) =>
  new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(num);

function calcVariantStock(v: CartVariantOption): number {
  if (v.stock !== undefined && v.stock !== null) return v.stock;
  if (v.inventory && Array.isArray(v.inventory)) {
    return v.inventory.reduce((sum, inv) => sum + (inv.stock || 0), 0);
  }
  return 0;
}

export default function CartItem({
  item,
  onUpdateQty,
  onRemove,
  selected,
  onToggleSelect,
  onChangeVariant,
}: CartItemProps) {
  const [showDropdown, setShowDropdown] = useState(false);
  const [variants, setVariants] = useState<CartVariantOption[]>([]);
  const [loadingVariants, setLoadingVariants] = useState(false);

  const unitPrice = item.salePrice || item.price;
  const totalPrice = unitPrice * item.quantity;
  const stock = item.stock ?? 0;
  const isProductDisabled = !(item.isProductActive ?? true);
  const isOutOfStock = stock === 0;

  const handleIncrease = () => {
    if (isOutOfStock || isProductDisabled) return;
    const newQty = item.quantity + 1;
    if (newQty > stock) {
      toast.error(`Số lượng yêu cầu vượt quá tồn kho. Hiện chỉ còn ${stock} sản phẩm.`);
      return;
    }
    onUpdateQty(item.product, item.variant, newQty);
  };

  const handleDecrease = () => {
    if (isOutOfStock || isProductDisabled) return;
    if (item.quantity > 1) onUpdateQty(item.product, item.variant, item.quantity - 1);
  };

  useEffect(() => {
    if (!showDropdown || variants.length > 0) return;
    async function loadVariants() {
      try {
        setLoadingVariants(true);
        const res = await fetch(`${API_URL}/products/${item.product}`).then((r) => r.json());
        if (res?.success && res.data?.variants) {
          setVariants(res.data.variants);
        }
      } catch (err) {
        console.error('Failed to load variants in cart item:', err);
      } finally {
        setLoadingVariants(false);
      }
    }
    loadVariants();
  }, [showDropdown, item.product, variants.length]);

  if (isProductDisabled) {
    return (
      <>
        <div className='hidden lg:grid lg:grid-cols-[50px_1fr_180px_120px_130px_120px_80px] gap-4 items-center bg-red-50/30 px-6 py-4 border-b border-red-100'>
          <div className='flex justify-center'>
            <input type='checkbox' checked={false} disabled className='rounded border-slate-300 w-4 h-4 opacity-40 cursor-not-allowed' />
          </div>
          <div className='flex items-center gap-3 min-w-0 opacity-60'>
            <div className='h-20 w-20 rounded-lg border border-slate-100 bg-slate-50 overflow-hidden flex items-center justify-center p-1.5 shrink-0'>
              <img src={item.imageUrl} alt={item.name} className='h-full w-full object-contain' referrerPolicy='no-referrer' />
            </div>
            <div className='min-w-0 space-y-1'>
              <div className='font-bold text-slate-800 text-xs line-clamp-2 leading-snug'>{item.name}</div>
          <div className='text-[10px] text-slate-500 font-medium'>
            Phân loại: {formatVariantLabel(undefined, item.selectedColor, item.selectedStorage, item.selectedAttributes)}
          </div>
              <span className='inline-flex items-center gap-1 bg-red-100 text-red-700 text-[8px] font-extrabold px-1.5 py-0.5 rounded uppercase'>
                <AlertTriangle size={8} /> Đã ngừng kinh doanh
              </span>
            </div>
          </div>
          <div className='text-xs text-slate-400 italic'>---</div>
          <div className='text-center text-xs font-bold text-slate-400 font-mono line-through'>{formatVND(unitPrice)}</div>
          <div className='flex justify-center'>
            <span className='text-[9px] font-bold text-red-500 bg-red-50 px-2 py-1 rounded'>Đã ngừng KD</span>
          </div>
          <div className='text-center text-xs font-black text-slate-300 font-mono'>{formatVND(0)}</div>
          <div className='flex justify-center'>
            <button onClick={() => onRemove(item.product, item.variant)} className='h-7 w-7 rounded-lg border border-red-200 bg-white flex items-center justify-center text-red-400 hover:text-red-600 cursor-pointer' title='Xóa sản phẩm'>
              <Trash2 size={13} />
            </button>
          </div>
        </div>

        <div className='lg:hidden bg-red-50/30 rounded-xl border border-red-100 p-4 flex gap-3 items-start'>
          <input type='checkbox' checked={false} disabled className='mt-1.5 rounded border-slate-300 w-4 h-4 opacity-40 cursor-not-allowed' />
          <div className='h-16 w-16 rounded-lg border border-slate-100 bg-slate-50 overflow-hidden flex items-center justify-center p-1 shrink-0 opacity-60'>
            <img src={item.imageUrl} alt={item.name} className='h-full w-full object-contain' referrerPolicy='no-referrer' />
          </div>
          <div className='flex-1 min-w-0 space-y-1.5'>
            <div className='font-bold text-slate-800 text-xs line-clamp-2 leading-snug'>{item.name}</div>
          <div className='text-[10px] text-slate-500 font-medium'>
            Phân loại: {formatVariantLabel(undefined, item.selectedColor, item.selectedStorage, item.selectedAttributes)}
          </div>
            <span className='inline-flex items-center gap-1 bg-red-100 text-red-700 text-[8px] font-extrabold px-1.5 py-0.5 rounded uppercase'>
              <AlertTriangle size={8} /> Đã ngừng KD
            </span>
            <div className='flex items-center justify-between pt-1 border-t border-red-100 text-[10px] text-slate-400'>
              <div>Tổng: <strong className='text-slate-300 font-mono line-through'>{formatVND(totalPrice)}</strong></div>
              <button onClick={() => onRemove(item.product, item.variant)} className='text-red-400 hover:text-red-600 cursor-pointer bg-transparent border-none'>
                <Trash2 size={12} />
              </button>
            </div>
          </div>
        </div>
      </>
    );
  }

  return (
    <>
      <div className={`hidden lg:grid lg:grid-cols-[50px_1fr_180px_120px_130px_120px_80px] gap-4 items-center bg-white px-6 py-4 border-b border-slate-100 hover:bg-slate-50/30 transition-colors relative ${showDropdown ? 'z-50' : 'z-10'} ${isOutOfStock ? 'opacity-70' : ''}`}>
        <div className='flex justify-center'>
          <input
            type='checkbox'
            checked={selected}
            disabled={isOutOfStock}
            onChange={() => onToggleSelect(item.product, item.variant)}
            className={`rounded border-slate-300 text-primary focus:ring-primary w-4 h-4 ${isOutOfStock ? 'opacity-40 cursor-not-allowed' : 'cursor-pointer'}`}
          />
        </div>

        <div className='flex items-center gap-3 min-w-0'>
          <div className='h-20 w-20 rounded-lg border border-slate-100 bg-slate-50 overflow-hidden flex items-center justify-center p-1.5 shrink-0'>
            <img src={item.imageUrl} alt={item.name} className='h-full w-full object-contain' referrerPolicy='no-referrer' />
          </div>
          <div className='min-w-0 space-y-1'>
            <div className='font-bold text-slate-800 text-xs line-clamp-2 leading-snug hover:text-primary transition-colors'>{item.name}</div>
            <div className='flex gap-1 items-center flex-wrap'>
              <span className='bg-red-50 text-primary text-[8px] font-extrabold px-1.5 py-0.5 rounded uppercase tracking-wider scale-90 origin-left'>Chính hãng</span>
              {isOutOfStock ? (
                <span className='bg-red-100 text-red-700 text-[8px] font-extrabold px-1.5 py-0.5 rounded uppercase tracking-wider scale-90 origin-left'>Đã hết hàng</span>
              ) : stock < 10 ? (
                <span className='bg-orange-50 text-orange-700 text-[8px] font-extrabold px-1.5 py-0.5 rounded tracking-wider scale-90 origin-left'>Chỉ còn {stock} sản phẩm</span>
              ) : null}
            </div>
          </div>
        </div>

        <div className='text-xs text-slate-500 font-medium relative'>
          <button
            onClick={() => !isOutOfStock && setShowDropdown(!showDropdown)}
            disabled={isOutOfStock}
            className={`flex items-center justify-between text-left p-2 rounded-xl border border-slate-100 transition-colors cursor-pointer w-full group ${isOutOfStock ? 'opacity-50 cursor-not-allowed bg-slate-50' : 'hover:border-slate-200 bg-slate-50/50 hover:bg-slate-50'}`}
          >
            <div className='space-y-0.5 min-w-[110px] max-w-[130px] min-h-[28px] flex flex-col justify-center'>
              <span className='block text-slate-400 text-[8px] uppercase font-bold tracking-wider'>Phân loại:</span>
              <span className='font-bold text-slate-700 text-[10px] block truncate group-hover:text-primary transition-colors'>
                {formatVariantLabel(
                  typeof item.variant === 'object' ? item.variant : undefined,
                  item.selectedColor,
                  item.selectedStorage,
                  item.selectedAttributes,
                )}
              </span>
            </div>
            {!isOutOfStock && <ChevronDown size={11} className={`text-slate-400 shrink-0 transition-transform duration-200 ${showDropdown ? 'rotate-180' : ''}`} />}
          </button>

          {showDropdown && !isOutOfStock && (
            <CartVariantSelectorPopover
              variants={variants}
              currentVariantId={item.variant}
              loading={loadingVariants}
              calcVariantStock={calcVariantStock}
              onSelect={(vId) => {
                onChangeVariant(item.product, item.variant, vId, item.quantity);
                setShowDropdown(false);
              }}
            />
          )}
        </div>

        <div className='text-center text-xs font-bold text-slate-700 font-mono'>{formatVND(unitPrice)}</div>

        <div className='flex justify-center'>
          {isOutOfStock ? (
            <span className='text-[9px] font-bold text-red-500 bg-red-50 px-2.5 py-1.5 rounded-lg'>Hết hàng</span>
          ) : (
            <div className='flex items-center border border-slate-200 rounded-lg overflow-hidden bg-white shadow-2xs'>
              <button disabled={item.quantity <= 1} onClick={handleDecrease} className='px-2 py-1.5 hover:bg-slate-50 border-none bg-transparent cursor-pointer disabled:opacity-40 text-slate-800'><Minus size={10} /></button>
              <span className='px-2.5 py-1 text-[10px] font-black text-slate-800 text-center min-w-[24px] border-x border-slate-200'>{item.quantity}</span>
              <button onClick={handleIncrease} disabled={item.quantity >= stock} className='px-2 py-1.5 hover:bg-slate-50 border-none bg-transparent cursor-pointer disabled:opacity-40 text-slate-800'><Plus size={10} /></button>
            </div>
          )}
        </div>

        <div className={`text-center text-xs font-black font-mono ${isOutOfStock ? 'text-slate-300' : 'text-primary'}`}>
          {isOutOfStock ? formatVND(0) : formatVND(totalPrice)}
        </div>

        <div className='flex justify-center'>
          <button onClick={() => onRemove(item.product, item.variant)} className='h-7 w-7 rounded-lg border border-slate-100 bg-white flex items-center justify-center text-slate-400 hover:text-primary hover:border-red-200 hover:bg-red-50 cursor-pointer transition-all shadow-2xs' title='Xóa sản phẩm'>
            <Trash2 size={13} />
          </button>
        </div>
      </div>

      <div className={`lg:hidden bg-white rounded-xl border border-slate-100 shadow-xs p-4 flex gap-3 items-start transition-all relative ${showDropdown ? 'z-50' : 'z-10'} ${isOutOfStock ? 'opacity-70' : ''}`}>
        <input type='checkbox' checked={selected} disabled={isOutOfStock} onChange={() => onToggleSelect(item.product, item.variant)} className={`mt-1.5 rounded border-slate-300 text-primary w-4 h-4 ${isOutOfStock ? 'opacity-40 cursor-not-allowed' : 'cursor-pointer'}`} />
        <div className='h-16 w-16 rounded-lg border border-slate-100 bg-slate-50 overflow-hidden flex items-center justify-center p-1 shrink-0'>
          <img src={item.imageUrl} alt={item.name} className='h-full w-full object-contain' referrerPolicy='no-referrer' />
        </div>
        <div className='flex-1 min-w-0 space-y-1.5 relative'>
          <div className='font-bold text-slate-800 text-xs line-clamp-2 leading-snug'>{item.name}</div>
          <div className='text-[10px] text-slate-500 font-medium'>
            Phân loại: {formatVariantLabel(undefined, item.selectedColor, item.selectedStorage, item.selectedAttributes)}
          </div>
          <div className='flex items-center justify-between pt-1 border-t border-slate-100 text-[10px]'>
            <strong className='text-primary font-mono'>{isOutOfStock ? formatVND(0) : formatVND(totalPrice)}</strong>
            <div className='flex items-center gap-2'>
              {!isOutOfStock && (
                <div className='flex items-center border border-slate-200 rounded-md overflow-hidden bg-white'>
                  <button disabled={item.quantity <= 1} onClick={handleDecrease} className='px-1.5 py-1 bg-transparent border-none'><Minus size={10} /></button>
                  <span className='px-2 text-[10px] font-bold'>{item.quantity}</span>
                  <button disabled={item.quantity >= stock} onClick={handleIncrease} className='px-1.5 py-1 bg-transparent border-none'><Plus size={10} /></button>
                </div>
              )}
              <button onClick={() => onRemove(item.product, item.variant)} className='text-slate-400 hover:text-red-500 bg-transparent border-none cursor-pointer'>
                <Trash2 size={12} />
              </button>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
