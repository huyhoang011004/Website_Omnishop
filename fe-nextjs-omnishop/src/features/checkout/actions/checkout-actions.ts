import {
  fetchVouchers,
  findVoucherByCode,
  calcVoucherValue,
  applyVoucherServer,
  type VoucherLike,
} from '@/features/cart/actions/cart-actions';
import type { CartItem } from '@/features/cart/hooks/useCartStore';
import { getVariantAttributes } from '@/features/products/utils/variant-attributes';
import type { User } from '@/types/auth';
import type { FlashSaleProductItem, PublicSettings } from '@/types/common';
import type { Branch, Category, Product, ProductVariant } from '@/types/product';

const API_URL = (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000') + '/api/v1';
const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';

export interface OrderSubmitPayload {
  orderItems: Array<{ product: string; variantId: string | null; qty: number }>;
  shippingAddress: {
    fullName: string;
    phone: string;
    province: string;
    district: string;
    ward: string;
    streetAddress: string;
  };
  paymentMethod: string;
  discountDMember: number;
  tradeInBonus: number;
  shippingPrice: number;
  branchId: string;
  appliedVoucher: string | null;
  discountVoucher: number;
}

export async function fetchPublicSettings(): Promise<PublicSettings | null> {
  try {
    const res = await fetch(`${API_URL}/settings/public`, { cache: 'no-store' });
    if (!res.ok) return null;
    const json = await res.json();
    return (json?.data ?? json) as PublicSettings;
  } catch {
    return null;
  }
}

export async function loadCheckoutData(
  buyNow: boolean,
  productId?: string,
  variantId?: string,
  qty?: number,
) {
  try {
    const [profileRes, branchesRes, vouchersRes, flashSaleRes, settings] = await Promise.all([
      fetch('/api/auth/me').then((r) => r.json()),
      fetch(`${API_URL}/branches`).then((r) => r.json()),
      fetchVouchers(),
      fetch(`${API_URL}/flash-sales/current`, { cache: 'no-store' })
        .then((r) => r.json())
        .catch(() => null),
      fetchPublicSettings(),
    ]);

    let buyNowItem: CartItem | null = null;
    let productDetails: Record<string, Product> = {};

    if (buyNow && productId) {
      const productRes = await fetch(`${API_URL}/products/${productId}`).then((r) => r.json());
      if (productRes?.success && productRes.data) {
        const prod: Product = productRes.data;
        const activeVariant: Partial<ProductVariant> =
          prod.variants?.find((v) => v._id === variantId) || prod.variants?.[0] || {};
        const rawThumb =
          activeVariant.variantImage ||
          prod.images?.find((img) => img.isThumbnail)?.url ||
          prod.images?.[0]?.url ||
          prod.imageUrl ||
          '/placeholder-product.png';

        let currentSalePrice = Number(
          activeVariant.salePrice ?? activeVariant.price ?? prod.priceRange?.min ?? 0,
        );

        if (flashSaleRes?.success && flashSaleRes.data?.products) {
          const fsProduct = (flashSaleRes.data.products as FlashSaleProductItem[]).find((p) => {
            const pId = typeof p.product === 'object' && p.product !== null ? p.product._id : p.product;
            return String(pId) === String(prod._id);
          });
          if (fsProduct?.flashSalePrice) {
            currentSalePrice = fsProduct.flashSalePrice;
          }
        }

        const catSlug =
          typeof prod.category === 'object' && prod.category !== null
            ? (prod.category as Category).slug || 'san-pham'
            : 'san-pham';

        buyNowItem = {
          product: prod._id,
          variant: activeVariant._id || 'default',
          name: prod.name,
          imageUrl: rawThumb.startsWith('http') ? rawThumb : `${API_BASE}${rawThumb}`,
          quantity: qty || 1,
          price: currentSalePrice,
          salePrice: currentSalePrice,
          selectedColor: activeVariant.color || '',
          selectedStorage:
            activeVariant.ram && activeVariant.rom
              ? `${activeVariant.ram}/${activeVariant.rom}`
              : activeVariant.storage || '',
          selectedAttributes: getVariantAttributes(activeVariant),
          slug: prod.slug,
          categorySlug: catSlug,
        };
        productDetails = { [prod._id]: prod };
      }
    }

    return {
      profile: (profileRes?.success && profileRes.data ? profileRes.data.user : null) as User | null,
      branches: (branchesRes?.success ? branchesRes.branches || branchesRes.data || [] : []) as Branch[],
      vouchers: vouchersRes || [],
      buyNowItem,
      productDetails,
      settings,
    };
  } catch (err) {
    console.error('Failed to load checkout data', err);
    return {
      profile: null as User | null,
      branches: [] as Branch[],
      vouchers: [] as VoucherLike[],
      buyNowItem: null as CartItem | null,
      productDetails: {} as Record<string, Product>,
      settings: null as PublicSettings | null,
    };
  }
}

export async function loadProductDetails(productIds: string[]): Promise<Record<string, Product>> {
  try {
    const detailsMap: Record<string, Product> = {};
    await Promise.all(
      productIds.map(async (id) => {
        const res = await fetch(`${API_URL}/products/${id}`).then((r) => r.json());
        if (res?.success && res.data) {
          detailsMap[id] = res.data as Product;
        }
      }),
    );
    return detailsMap;
  } catch (err) {
    console.error('Failed to load product details for branch stock check:', err);
    return {};
  }
}

export async function applyVoucherCode(code: string, selectedTotalPrice: number) {
  try {
    const srv = await applyVoucherServer(code);
    if (srv.status === 200 && srv.data?.success) {
      const payload = srv.data.data || srv.data;
      return {
        success: true,
        voucher: { code: payload.voucherCode || code } as VoucherLike,
        discountAmount: (payload.discountAmount || 0) as number,
        message: 'Áp dụng mã thành công!',
      };
    }

    if (srv.status === 401) {
      const result = await findVoucherByCode(code, selectedTotalPrice);
      if (!result?.voucher) {
        return { success: false, message: 'Mã không hợp lệ hoặc đã hết hạn' };
      }
      if (!result.value || result.value <= 0) {
        return { success: false, message: 'Mã chưa đạt điều kiện áp dụng cho các sản phẩm đã chọn' };
      }
      return {
        success: true,
        voucher: result.voucher,
        discountAmount: result.value,
        message: 'Áp dụng mã (tạm tính) thành công!',
      };
    }

    return { success: false, message: srv.data?.message || 'Mã không hợp lệ hoặc đã hết hạn' };
  } catch {
    return { success: false, message: 'Lỗi khi kiểm tra mã giảm giá' };
  }
}

export async function placeOrder(payload: OrderSubmitPayload) {
  try {
    const res = await fetch('/api/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    return await res.json();
  } catch {
    return { success: false, message: 'Lỗi kết nối khi đặt hàng' };
  }
}

export async function createMoMoPayment(orderId: string) {
  try {
    const res = await fetch('/api/payments/momo', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ orderId }),
    });
    return await res.json();
  } catch {
    return { success: false, message: 'Lỗi kết nối khi tạo thanh toán MoMo' };
  }
}

export async function createVNPayPayment(orderId: string) {
  try {
    const res = await fetch('/api/payments/vnpay', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ orderId }),
    });
    return await res.json();
  } catch {
    return { success: false, message: 'Lỗi kết nối khi tạo thanh toán VNPay' };
  }
}

export async function calculateShippingFee(payload: {
  fromDistrictId: number;
  toDistrictId?: number;
  toDistrictName?: string;
  toWardCode?: string;
  toWardName?: string;
  weight?: number;
  insuredValue?: number;
}) {
  try {
    const res = await fetch(`${API_URL}/ghn/fee`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    return await res.json();
  } catch {
    return {
      success: true,
      data: { fee: 40000, serviceName: 'GHN (fallback)', estimatedDeliveryTime: '', fallback: true },
      message: 'Không thể kết nối GHN, sử dụng phí mặc định',
    };
  }
}

export { fetchVouchers, findVoucherByCode, calcVoucherValue, applyVoucherServer };
