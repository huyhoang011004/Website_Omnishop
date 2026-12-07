import { useEffect, useMemo, useState } from 'react';
import {
  calcVoucherValue,
  type VoucherLike,
} from '@/features/cart/actions/cart-actions';
import { applyVoucherCode } from '@/features/checkout/actions/checkout-actions';

interface UseCheckoutVoucherProps {
  selectedTotalPrice: number;
  setAlert: (alert: { type: 'success' | 'error'; message: string } | null) => void;
}

export function useCheckoutVoucher({ selectedTotalPrice, setAlert }: UseCheckoutVoucherProps) {
  const [vouchers, setVouchers] = useState<VoucherLike[]>([]);
  const [manualVoucher, setManualVoucher] = useState<VoucherLike | null | undefined>(undefined);
  const [manualDiscount, setManualDiscount] = useState<number | null>(null);
  const [showVoucherModal, setShowVoucherModal] = useState(false);
  const [voucherCode, setVoucherCode] = useState('');
  const [voucherLoading, setVoucherLoading] = useState(false);

  const applicableVouchers = useMemo(
    () =>
      vouchers
        .map((v) => ({ ...v, _value: calcVoucherValue(v, selectedTotalPrice) }))
        .filter((v): v is typeof v & { _value: number } => v._value !== null && v._value > 0)
        .sort((a, b) => b._value - a._value),
    [vouchers, selectedTotalPrice],
  );

  const { appliedVoucher, discountAmount, bestVoucherCode } = useMemo(() => {
    const best = applicableVouchers[0] ?? null;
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
  }, [applicableVouchers, manualVoucher, manualDiscount, selectedTotalPrice]);

  const setAppliedVoucher = (v: VoucherLike | null) => {
    setManualVoucher(v);
    if (!v) setManualDiscount(0);
  };

  const setDiscountAmount = (amt: number) => setManualDiscount(amt);

  const applyVoucherByCode = async (codeInput: string) => {
    const code = codeInput.trim().toUpperCase();
    if (!code) return;
    setVoucherLoading(true);
    try {
      const result = await applyVoucherCode(code, selectedTotalPrice);
      if (result.success && result.voucher) {
        setManualVoucher(result.voucher);
        setManualDiscount(result.discountAmount ?? 0);
        setAlert({ type: 'success', message: result.message });
        setVoucherCode('');
        setShowVoucherModal(false);
      } else {
        setAlert({ type: 'error', message: result.message });
      }
    } finally {
      setVoucherLoading(false);
    }
  };

  const handleApplyVoucher = () => applyVoucherByCode(voucherCode);

  return {
    vouchers,
    setVouchers,
    appliedVoucher,
    setAppliedVoucher,
    discountAmount,
    setDiscountAmount,
    bestVoucherCode,
    showVoucherModal,
    setShowVoucherModal,
    voucherCode,
    setVoucherCode,
    voucherLoading,
    applicableVouchers,
    handleApplyVoucher,
    applyVoucherByCode,
  };
}
