import { useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import { useRouter } from 'next/navigation';
import { useCartStore } from '@/features/cart/hooks/useCartStore';
import { getVariantAttributes } from '@/features/products/utils/variant-attributes';
import {
  fetchVouchers,
  findVoucherByCode,
  calcVoucherValue,
  applyVoucherServer,
  type VoucherLike,
} from '@/features/cart/actions/cart-actions';
import type { Product, ProductVariant } from '@/types/product';

const API_URL = (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000') + '/api/v1';

export function useCartPage() {
  const router = useRouter();
  const mounted = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );

  const cartItems = useCartStore((state) => state.items);
  const updateQuantity = useCartStore((state) => state.updateQuantity);
  const removeItem = useCartStore((state) => state.removeItem);
  const selected = useCartStore((state) => state.selected);
  const toggleSelectItem = useCartStore((state) => state.toggleSelectItem);
  const setSelectedItems = useCartStore((state) => state.setSelectedItems);
  const fetchCart = useCartStore((state) => state.fetchCart);

  const [voucherLoading, setVoucherLoading] = useState(false);
  const [vouchers, setVouchers] = useState<VoucherLike[]>([]);
  const [manualVoucher, setManualVoucher] = useState<VoucherLike | null | undefined>(undefined);
  const [manualDiscount, setManualDiscount] = useState<number | null>(null);
  const [showVoucherModal, setShowVoucherModal] = useState(false);
  const [confirmRemoveOpen, setConfirmRemoveOpen] = useState(false);
  const [alert, setAlert] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  useEffect(() => {
    fetchCart();
  }, [fetchCart]);

  useEffect(() => {
    fetchVouchers().then(setVouchers);
  }, []);

  const selectedItems = cartItems.filter((item) => selected.includes(`${item.product}|${item.variant}`));
  const validItems = cartItems.filter((item) => (item.isProductActive ?? true) && (item.stock ?? 0) > 0);
  const selectedTotalPrice = selectedItems.reduce(
    (sum, item) => sum + (item.salePrice || item.price) * item.quantity,
    0,
  );

  const { appliedVoucher, discountAmount, bestVoucherCode } = useMemo(() => {
    if (!vouchers || vouchers.length === 0) {
      return {
        appliedVoucher: manualVoucher ?? null,
        discountAmount: manualDiscount ?? 0,
        bestVoucherCode: null as string | null,
      };
    }
    const applicable = vouchers
      .map((v) => ({ ...v, _value: calcVoucherValue(v, selectedTotalPrice) }))
      .filter((v): v is typeof v & { _value: number } => v._value !== null && v._value > 0)
      .sort((a, b) => b._value - a._value);

    const best = applicable[0] ?? null;
    if (manualVoucher === null) {
      return { appliedVoucher: null, discountAmount: 0, bestVoucherCode: best?.code ?? null };
    }
    if (manualVoucher !== undefined) {
      const val = manualDiscount ?? calcVoucherValue(manualVoucher, selectedTotalPrice) ?? 0;
      if (val > 0) {
        return { appliedVoucher: manualVoucher, discountAmount: val, bestVoucherCode: best?.code ?? null };
      }
    }
    return {
      appliedVoucher: best,
      discountAmount: best ? best._value : 0,
      bestVoucherCode: best?.code ?? null,
    };
  }, [vouchers, selectedTotalPrice, manualVoucher, manualDiscount]);

  const setAppliedVoucher = (v: VoucherLike | null) => {
    setManualVoucher(v);
    if (!v) setManualDiscount(0);
  };
  const setDiscountAmount = (amt: number) => setManualDiscount(amt);

  useEffect(() => {
    if (!alert) return;
    const timer = setTimeout(() => setAlert(null), 4000);
    return () => clearTimeout(timer);
  }, [alert]);

  const handleUpdateQty = async (productId: string, variantId: string, qty: number) => {
    if (qty < 1) return;
    const success = await updateQuantity(productId, variantId, qty);
    if (!success) setAlert({ type: 'error', message: 'Không thể cập nhật số lượng (Vượt quá tồn kho)' });
  };

  const handleRemoveItem = async (productId: string, variantId: string) => {
    const success = await removeItem(productId, variantId);
    setAlert(
      success
        ? { type: 'success', message: 'Đã xóa sản phẩm khỏi giỏ hàng' }
        : { type: 'error', message: 'Lỗi khi xóa sản phẩm' },
    );
  };

  const allKeys = cartItems.map((item) => `${item.product}|${item.variant}`);
  const isAllSelected = cartItems.length > 0 && selected.length === cartItems.length;
  const handleSelectAll = () => setSelectedItems(isAllSelected ? [] : allKeys);

  const handleRequestRemoveSelected = () => {
    if (selected.length === 0) {
      setAlert({ type: 'error', message: 'Vui lòng chọn ít nhất 1 sản phẩm để xóa' });
      return;
    }
    setConfirmRemoveOpen(true);
  };

  const handleConfirmRemoveSelected = async () => {
    setVoucherLoading(true);
    try {
      let successCount = 0;
      for (const key of selected) {
        const [prodId, varId] = key.split('|');
        if (await removeItem(prodId, varId)) successCount++;
      }
      if (successCount > 0) {
        setSelectedItems([]);
        setAlert({ type: 'success', message: `Đã xóa thành công ${successCount} sản phẩm` });
      }
    } catch {
      setAlert({ type: 'error', message: 'Lỗi khi xóa các sản phẩm đã chọn' });
    } finally {
      setVoucherLoading(false);
      setConfirmRemoveOpen(false);
    }
  };

  const applyVoucherByCode = async (codeInput: string) => {
    const code = codeInput.trim().toUpperCase();
    if (!code) return;
    setVoucherLoading(true);
    try {
      const srv = await applyVoucherServer(code);
      if (srv.status === 200 && srv.data?.success) {
        const payload = srv.data.data || srv.data;
        setAppliedVoucher({ code: payload.voucherCode || code });
        setDiscountAmount(payload.discountAmount || 0);
        setAlert({ type: 'success', message: 'Áp dụng mã thành công!' });
        setShowVoucherModal(false);
        return;
      }
      if (srv.status === 401) {
        const result = await findVoucherByCode(code, selectedTotalPrice);
        if (result?.voucher && result.value && result.value > 0) {
          setAppliedVoucher(result.voucher);
          setDiscountAmount(result.value);
          setAlert({ type: 'success', message: 'Áp dụng mã giảm giá thành công!' });
          setShowVoucherModal(false);
        } else {
          setAlert({ type: 'error', message: 'Mã không hợp lệ hoặc chưa đạt điều kiện áp dụng' });
        }
        return;
      }
      setAlert({ type: 'error', message: srv.data?.message || 'Không thể áp dụng mã' });
    } catch {
      setAlert({ type: 'error', message: 'Lỗi khi kiểm tra mã giảm giá' });
    } finally {
      setVoucherLoading(false);
    }
  };

  const handleChangeVariant = async (
    productId: string,
    oldVariantId: string,
    newVariantId: string,
    quantity: number,
  ) => {
    if (oldVariantId === newVariantId) return;
    setVoucherLoading(true);
    try {
      const res = await fetch(`${API_URL}/products/${productId}`).then((r) => r.json());
      const product: Product | undefined = res?.success ? res.data : undefined;
      const newVariant = product?.variants?.find((v: ProductVariant) => v._id === newVariantId);
      if (!product || !newVariant) return;

      const thumbnail =
        newVariant.variantImage ||
        product.images?.find((img) => img.isThumbnail)?.url ||
        product.imageUrl ||
        '/placeholder-product.png';

      const success = await useCartStore.getState().changeVariant(productId, oldVariantId, newVariantId, quantity, {
        imageUrl: thumbnail.startsWith('http')
          ? thumbnail
          : `${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000'}${thumbnail}`,
        price: Number(newVariant.price),
        salePrice: Number(newVariant.salePrice ?? newVariant.price),
        selectedColor: newVariant.color,
        selectedStorage:
          newVariant.ram && newVariant.rom ? `${newVariant.ram}/${newVariant.rom}` : newVariant.storage || '',
        selectedAttributes: getVariantAttributes(newVariant),
      });

      if (success) {
        const oldKey = `${productId}|${oldVariantId}`;
        const newKey = `${productId}|${newVariantId}`;
        if (selected.includes(oldKey)) setSelectedItems([...selected.filter((k) => k !== oldKey), newKey]);
        setAlert({ type: 'success', message: 'Đã đổi phân loại thành công!' });
      } else {
        setAlert({ type: 'error', message: 'Không thể đổi phân loại mới (Vượt quá tồn kho)' });
      }
    } catch {
      setAlert({ type: 'error', message: 'Lỗi hệ thống khi đổi phân loại' });
    } finally {
      setVoucherLoading(false);
    }
  };

  const handleCheckout = () => {
    if (!selected || selected.length === 0) {
      setAlert({ type: 'error', message: 'Vui lòng chọn ít nhất 1 sản phẩm để thanh toán' });
      return;
    }
    const invalidItem = selectedItems.find((i) => !(i.isProductActive ?? true) || (i.stock ?? 0) === 0);
    if (invalidItem) {
      setAlert({ type: 'error', message: 'Sản phẩm đã hết hàng hoặc ngừng kinh doanh, vui lòng bỏ chọn và thử lại' });
      return;
    }
    router.push('/checkout');
  };

  const applicableVouchers = vouchers
    .map((v) => ({ ...v, _value: calcVoucherValue(v, selectedTotalPrice) }))
    .filter((v): v is typeof v & { _value: number } => v._value !== null && v._value > 0)
    .sort((a, b) => b._value - a._value);

  return {
    mounted,
    cartItems,
    selected,
    validItems,
    selectedTotalPrice,
    isAllSelected,
    voucherLoading,
    vouchers,
    appliedVoucher,
    setAppliedVoucher,
    discountAmount,
    setDiscountAmount,
    bestVoucherCode,
    showVoucherModal,
    setShowVoucherModal,
    confirmRemoveOpen,
    setConfirmRemoveOpen,
    alert,
    toggleSelectItem,
    handleUpdateQty,
    handleRemoveItem,
    handleSelectAll,
    handleRequestRemoveSelected,
    handleConfirmRemoveSelected,
    applyVoucherByCode,
    handleChangeVariant,
    handleCheckout,
    applicableVouchers,
  };
}
