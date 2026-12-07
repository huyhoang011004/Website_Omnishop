import { useState } from 'react';
import { useRouter } from 'next/navigation';
import type { CartItem } from '@/features/cart/hooks/useCartStore';
import type { VoucherLike } from '@/features/cart/actions/cart-actions';
import {
  createMoMoPayment,
  createVNPayPayment,
  placeOrder,
} from '@/features/checkout/actions/checkout-actions';

interface UseCheckoutSubmitProps {
  buyNow: boolean;
  cartItems: CartItem[];
  removeItem: (productId: string, variantId: string) => Promise<boolean>;
  fullName: string;
  phone: string;
  province: string;
  district: string;
  ward: string;
  streetAddress: string;
  selectedBranchId: string;
  paymentMethod: string;
  shippingPrice: number;
  appliedVoucher: VoucherLike | null;
  discountAmount: number;
  grandTotal: number;
  setAlert: (alert: { type: 'success' | 'error'; message: string } | null) => void;
}

export function useCheckoutSubmit({
  buyNow,
  cartItems,
  removeItem,
  fullName,
  phone,
  province,
  district,
  ward,
  streetAddress,
  selectedBranchId,
  paymentMethod,
  shippingPrice,
  appliedVoucher,
  discountAmount,
  grandTotal,
  setAlert,
}: UseCheckoutSubmitProps) {
  const router = useRouter();
  const [submitting, setSubmitting] = useState(false);
  const [isOrderCompleted, setIsOrderCompleted] = useState(false);

  const clearOrderedItems = async () => {
    if (buyNow) return;
    for (const item of cartItems) {
      await removeItem(item.product, item.variant);
    }
  };

  const handlePlaceOrder = async () => {
    if (!fullName.trim() || !phone.trim() || !province || !district.trim() || !ward.trim() || !streetAddress.trim()) {
      setAlert({ type: 'error', message: 'Vui lòng điền đầy đủ thông tin địa chỉ nhận hàng!' });
      return;
    }
    if (!selectedBranchId) {
      setAlert({ type: 'error', message: 'Vui lòng chọn chi nhánh đặt hàng!' });
      return;
    }

    setSubmitting(true);
    try {
      const data = await placeOrder({
        orderItems: cartItems.map((item) => ({
          product: item.product,
          variantId: item.variant !== 'default' ? item.variant : null,
          qty: item.quantity,
        })),
        shippingAddress: { fullName, phone, province, district, ward, streetAddress },
        paymentMethod,
        discountDMember: 0,
        tradeInBonus: 0,
        shippingPrice,
        branchId: selectedBranchId,
        appliedVoucher: appliedVoucher?.code || null,
        discountVoucher: discountAmount || 0,
      });

      if (!data.success) {
        setAlert({ type: 'error', message: data.message || 'Lỗi đặt hàng' });
        setSubmitting(false);
        return;
      }

      const orderId = data.data?._id || data.order?._id || data._id || '';

      if (paymentMethod === 'MOMO') {
        const momoRes = await createMoMoPayment(orderId);
        if (momoRes.success && momoRes.data?.payUrl) {
          setIsOrderCompleted(true);
          await clearOrderedItems();
          window.location.href = momoRes.data.payUrl;
        } else {
          setAlert({
            type: 'error',
            message: momoRes.message || 'Không thể tạo thanh toán MoMo. Vui lòng thanh toán từ trang Đơn hàng của tôi.',
          });
          setSubmitting(false);
        }
        return;
      }

      if (paymentMethod === 'VNPAY') {
        const vnpayRes = await createVNPayPayment(orderId);
        if (vnpayRes.success && vnpayRes.data?.paymentUrl) {
          setIsOrderCompleted(true);
          await clearOrderedItems();
          window.location.href = vnpayRes.data.paymentUrl;
        } else {
          setAlert({
            type: 'error',
            message: vnpayRes.message || 'Không thể tạo thanh toán VNPay. Vui lòng thanh toán từ trang Đơn hàng của tôi.',
          });
          setSubmitting(false);
        }
        return;
      }

      setIsOrderCompleted(true);
      await clearOrderedItems();
      router.replace(`/checkout/success?orderId=${orderId}&paymentMethod=${paymentMethod}&total=${grandTotal}`);
    } catch {
      setAlert({ type: 'error', message: 'Lỗi kết nối khi đặt hàng' });
      setSubmitting(false);
    }
  };

  return {
    submitting,
    isOrderCompleted,
    handlePlaceOrder,
  };
}
