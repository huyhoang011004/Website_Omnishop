import { useEffect, useState } from 'react';
import type { CartItem } from '@/features/cart/hooks/useCartStore';
import { calculateShippingFee } from '@/features/checkout/actions/checkout-actions';
import { VIETNAM_PROVINCES, getBranchRegion } from '@/features/checkout/components/checkout-utils';
import type { Branch } from '@/types/product';

const API_URL = (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000') + '/api/v1';

interface GhnProvince {
  provinceId: number;
  provinceName: string;
}

interface GhnDistrict {
  districtId: number;
  districtName: string;
}

interface GhnWard {
  wardCode: string;
  wardName: string;
}

interface UseCheckoutShippingProps {
  province: string;
  district: string;
  ward: string;
  selectedBranch: Branch | undefined;
  selectedBranchId: string;
  selectedTotalPrice: number;
  cartItems: CartItem[];
}

export function useCheckoutShipping({
  province,
  district,
  ward,
  selectedBranch,
  selectedBranchId,
  selectedTotalPrice,
  cartItems,
}: UseCheckoutShippingProps) {
  const [shippingPriceState, setShippingPriceState] = useState(30000);
  const [shippingLoading, setShippingLoading] = useState(false);
  const [estimatedDelivery, setEstimatedDelivery] = useState('');
  const [recipientDistrictId, setRecipientDistrictId] = useState<number | undefined>(undefined);
  const [recipientWardCode, setRecipientWardCode] = useState<string | undefined>(undefined);

  const effectiveDistrictId = province && district ? recipientDistrictId : undefined;
  const effectiveWardCode = effectiveDistrictId && ward ? recipientWardCode : undefined;
  const totalWeight = cartItems.reduce((sum, item) => sum + item.quantity * 500, 0);

  useEffect(() => {
    if (!province || !district) return;
    let cancelled = false;
    async function lookupDistrict() {
      try {
        const provRes = await fetch(`${API_URL}/ghn/provinces`).then((r) => r.json());
        if (!provRes.success || !provRes.data) return;
        const matchedProv = (provRes.data as GhnProvince[]).find(
          (p) => p.provinceName === province || province.includes(p.provinceName),
        );
        if (!matchedProv) return;

        const distRes = await fetch(`${API_URL}/ghn/districts`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ provinceId: matchedProv.provinceId }),
        }).then((r) => r.json());
        if (!distRes.success || !distRes.data) return;

        const matchedDist = (distRes.data as GhnDistrict[]).find(
          (d) => d.districtName === district || district.includes(d.districtName),
        );
        if (!cancelled) setRecipientDistrictId(matchedDist?.districtId);
      } catch {
        // ignore
      }
    }
    lookupDistrict();
    return () => {
      cancelled = true;
    };
  }, [province, district]);

  useEffect(() => {
    if (!effectiveDistrictId || !ward) return;
    let cancelled = false;
    async function lookupWard() {
      try {
        const wardRes = await fetch(`${API_URL}/ghn/wards`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ districtId: effectiveDistrictId }),
        }).then((r) => r.json());
        if (!wardRes.success || !wardRes.data) return;

        const matchedWard = (wardRes.data as GhnWard[]).find(
          (w) => w.wardName === ward || ward.includes(w.wardName),
        );
        if (!cancelled) setRecipientWardCode(matchedWard?.wardCode);
      } catch {
        // ignore
      }
    }
    lookupWard();
    return () => {
      cancelled = true;
    };
  }, [effectiveDistrictId, ward]);

  useEffect(() => {
    if (selectedTotalPrice > 2_000_000) return;

    if (!selectedBranch || !effectiveDistrictId || !effectiveWardCode) {
      if (selectedBranch && !selectedBranch.ghnDistrictId) {
        const recipient = VIETNAM_PROVINCES.find((p) => p.name === province);
        const branchInfo = getBranchRegion(selectedBranch.address);
        const fallbackFee =
          recipient?.name === branchInfo.province
            ? 30000
            : recipient?.region === branchInfo.region
              ? 40000
              : 60000;
        Promise.resolve().then(() => setShippingPriceState(fallbackFee));
      }
      return;
    }

    if (!selectedBranch.ghnDistrictId || selectedBranch.ghnDistrictId === 0) return;

    let cancelled = false;
    const fromDistrictId = selectedBranch.ghnDistrictId;
    async function fetchGHNFee() {
      setShippingLoading(true);
      try {
        const result = await calculateShippingFee({
          fromDistrictId,
          toDistrictId: effectiveDistrictId,
          toWardCode: effectiveWardCode,
          weight: totalWeight,
          insuredValue: selectedTotalPrice,
        });
        if (!cancelled && result?.success && result.data) {
          setShippingPriceState(result.data.fee || 30000);
          if (result.data.estimatedDeliveryTime) {
            const date = new Date(result.data.estimatedDeliveryTime);
            setEstimatedDelivery(
              date.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' }),
            );
          }
        }
      } catch {
        if (!cancelled) setShippingPriceState(30000);
      } finally {
        if (!cancelled) setShippingLoading(false);
      }
    }
    fetchGHNFee();
    return () => {
      cancelled = true;
    };
  }, [
    selectedBranch,
    selectedBranchId,
    effectiveDistrictId,
    effectiveWardCode,
    selectedTotalPrice,
    totalWeight,
    province,
  ]);

  const isFreeShipping = selectedTotalPrice > 2_000_000;
  return {
    shippingPrice: isFreeShipping ? 0 : shippingPriceState,
    shippingLoading: isFreeShipping ? false : shippingLoading,
    estimatedDelivery: isFreeShipping ? '' : estimatedDelivery,
  };
}
