import { useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useCartStore, type CartItem } from '@/features/cart/hooks/useCartStore';
import { loadCheckoutData, loadProductDetails } from '@/features/checkout/actions/checkout-actions';
import type { User } from '@/types/auth';
import type { Branch, Product } from '@/types/product';
import { useCheckoutAddress } from './useCheckoutAddress';
import { useCheckoutVoucher } from './useCheckoutVoucher';
import { useCheckoutShipping } from './useCheckoutShipping';
import { useCheckoutSubmit } from './useCheckoutSubmit';

export function useCheckoutState() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const buyNow = searchParams.get('buyNow') === 'true';
  const productId = searchParams.get('productId') || '';
  const variantId = searchParams.get('variantId') || '';
  const qty = parseInt(searchParams.get('qty') || '1', 10);

  const [buyNowItem, setBuyNowItem] = useState<CartItem | null>(null);
  const allCartItems = useCartStore((state) => state.items);
  const selected = useCartStore((state) => state.selected);
  const removeItem = useCartStore((state) => state.removeItem);

  const cartItems = useMemo(
    () =>
      buyNow
        ? buyNowItem
          ? [buyNowItem]
          : []
        : allCartItems.filter((item) => selected.includes(`${item.product}|${item.variant}`)),
    [buyNow, buyNowItem, allCartItems, selected],
  );

  const selectedTotalPrice = cartItems.reduce(
    (total, item) => total + (item.salePrice || item.price) * item.quantity,
    0,
  );

  const [profile, setProfile] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const mounted = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
  const [branches, setBranches] = useState<Branch[]>([]);
  const [selectedBranchId, setSelectedBranchId] = useState('');
  const [multiBranchEnabled, setMultiBranchEnabled] = useState(true);
  const [paymentMethod, setPaymentMethod] = useState('COD');
  const [productDetails, setProductDetails] = useState<Record<string, Product>>({});
  const [alert, setAlert] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const address = useCheckoutAddress();
  const voucher = useCheckoutVoucher({ selectedTotalPrice, setAlert });

  useEffect(() => {
    if (!alert) return;
    const timer = setTimeout(() => setAlert(null), 5000);
    return () => clearTimeout(timer);
  }, [alert]);

  useEffect(() => {
    if (!mounted) return;
    async function init() {
      try {
        const data = await loadCheckoutData(buyNow, productId, variantId, qty);
        if (!data.profile) {
          router.push('/login');
          return;
        }
        setProfile(data.profile);
        address.hydrateAddressFromUser(data.profile);

        setBranches(data.branches);
        const isMulti = data.settings?.multiBranchEnabled ?? true;
        setMultiBranchEnabled(isMulti);

        const defaultId = data.settings?.defaultBranchId;
        if (!isMulti && defaultId) {
          setSelectedBranchId(defaultId);
        } else if (defaultId && data.branches.some((b) => b._id === defaultId)) {
          setSelectedBranchId(defaultId);
        } else if (data.branches.length > 0) {
          setSelectedBranchId(data.branches[0]._id);
        }

        voucher.setVouchers(data.vouchers);
        if (data.buyNowItem) setBuyNowItem(data.buyNowItem);
        if (Object.keys(data.productDetails).length > 0) {
          setProductDetails((prev) => ({ ...prev, ...data.productDetails }));
        } else if (buyNow && productId) {
          router.push('/cart');
        }
      } catch (err) {
        console.error('Failed to load checkout data', err);
      } finally {
        setLoading(false);
      }
    }
    init();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mounted, buyNow, productId, variantId, qty]);

  const serializedProductIds = JSON.stringify(
    Array.from(new Set(cartItems.map((item) => item.product))).sort(),
  );

  useEffect(() => {
    if (cartItems.length === 0) return;
    const uniqueIds = Array.from(new Set(cartItems.map((item) => item.product)));
    loadProductDetails(uniqueIds).then((detailsMap) => {
      setProductDetails((prev) => ({ ...prev, ...detailsMap }));
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [serializedProductIds]);

  const selectedBranch = branches.find((b) => b._id === selectedBranchId);
  const shipping = useCheckoutShipping({
    province: address.province,
    district: address.district,
    ward: address.ward,
    selectedBranch,
    selectedBranchId,
    selectedTotalPrice,
    cartItems,
  });

  const grandTotal = Math.max(0, selectedTotalPrice + shipping.shippingPrice - voucher.discountAmount);

  const submit = useCheckoutSubmit({
    buyNow,
    cartItems,
    removeItem,
    fullName: address.fullName,
    phone: address.phone,
    province: address.province,
    district: address.district,
    ward: address.ward,
    streetAddress: address.streetAddress,
    selectedBranchId,
    paymentMethod,
    shippingPrice: shipping.shippingPrice,
    appliedVoucher: voucher.appliedVoucher,
    discountAmount: voucher.discountAmount,
    grandTotal,
    setAlert,
  });

  useEffect(() => {
    if (mounted && !loading && !buyNow && cartItems.length === 0 && !submit.isOrderCompleted) {
      router.push('/cart');
    }
  }, [mounted, loading, buyNow, cartItems.length, submit.isOrderCompleted, router]);

  return {
    cartItems,
    selectedTotalPrice,
    profile,
    setProfile,
    loading,
    mounted,
    ...address,
    branches,
    selectedBranchId,
    setSelectedBranchId,
    selectedBranch,
    multiBranchEnabled,
    paymentMethod,
    setPaymentMethod,
    ...voucher,
    productDetails,
    ...submit,
    ...shipping,
    alert,
    setAlert,
    grandTotal,
  };
}
