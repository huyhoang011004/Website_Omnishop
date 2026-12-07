import type { Branch, Order, OrderItem, Product } from '@/types';

export interface OrderBranchInfo {
  _id?: string;
  name?: string;
  address?: string;
  phone?: string;
}

export interface AdminOrderItem extends Omit<OrderItem, 'product' | 'variantId'> {
  product: string | (Product & { variants?: Array<{ _id?: string; color?: string; ram?: string; rom?: string; attributes?: Record<string, string> }> });
  variantId?: string | { _id?: string };
  selectedAttributes?: Record<string, string>;
}

export interface AdminOrder extends Omit<Order, 'orderItems'> {
  orderItems: AdminOrderItem[];
  deliveryBranch?: OrderBranchInfo | Branch | null;
  branch?: OrderBranchInfo | Branch | null;
  ghnOrderCode?: string;
  ghnExpectedDeliveryTime?: string;
  discountVoucher?: number;
  isReceived?: boolean;
  receivedAt?: string;
  returnCode?: string;
  returnReason?: string;
  returnStatus?: string;
  returnImages?: string[];
  returnNote?: string;
}

export const ORDER_STATUS_STYLE: Record<string, string> = {
  'Chờ xác nhận':
    'bg-amber-50 text-amber-600 border-amber-200 dark:bg-amber-950/30 dark:text-amber-400 dark:border-amber-800',
  'Chờ lấy hàng':
    'bg-indigo-50 text-indigo-600 border-indigo-200 dark:bg-indigo-950/30 dark:text-indigo-400 dark:border-indigo-800',
  'Đang giao':
    'bg-blue-50 text-blue-600 border-blue-200 dark:bg-blue-950/30 dark:text-blue-400 dark:border-blue-800',
  'Đã giao':
    'bg-emerald-50 text-emerald-600 border-emerald-200 dark:bg-emerald-950/30 dark:text-emerald-400 dark:border-emerald-800',
  'Đã hủy':
    'bg-red-50 text-red-600 border-red-200 dark:bg-red-950/30 dark:text-red-400 dark:border-red-800',
  'Trả hàng/Hoàn tiền':
    'bg-orange-50 text-orange-600 border-orange-200 dark:bg-orange-950/30 dark:text-orange-400 dark:border-orange-800',
};

export const STATUS_NEXT_ACTION: Record<
  string,
  { tableLabel: string; modalLabel: string; nextStatus: string }
> = {
  'Chờ xác nhận': {
    tableLabel: 'Duyệt',
    modalLabel: 'Duyệt đơn hàng',
    nextStatus: 'Chờ lấy hàng',
  },
  'Chờ lấy hàng': {
    tableLabel: 'Chuẩn bị hàng',
    modalLabel: 'Chuẩn bị hàng xong',
    nextStatus: 'Đang giao',
  },
  'Đang giao': {
    tableLabel: 'Đã giao',
    modalLabel: 'Xác nhận đã giao',
    nextStatus: 'Đã giao',
  },
};

export function getOrderItemVariantLabel(
  item: AdminOrderItem,
  withPrefix = false,
): string {
  const variantId =
    typeof item.variantId === 'object' && item.variantId !== null
      ? String(item.variantId._id ?? '')
      : String(item.variantId ?? '');

  const productObj = typeof item.product === 'object' && item.product !== null ? item.product : null;
  const variant = productObj?.variants?.find((v) => String(v._id ?? '') === variantId);

  const dynamicAttrs = item.selectedAttributes ?? variant?.attributes;
  if (dynamicAttrs && Object.keys(dynamicAttrs).length > 0) {
    return Object.entries(dynamicAttrs)
      .filter(([, val]) => Boolean(val))
      .map(([key, val]) => (withPrefix ? `${key}: ${val}` : val))
      .join(' | ');
  }

  const color = item.selectedColor || variant?.color || '';
  const ramRom =
    item.selectedStorage ||
    (variant?.ram && variant?.rom ? `${variant.ram}/${variant.rom}` : '');

  const parts = [
    color ? (withPrefix ? `Màu sắc: ${color}` : color) : '',
    ramRom ? (withPrefix ? `RAM/ROM: ${ramRom}` : ramRom) : '',
  ].filter(Boolean);

  return parts.length ? parts.join(' | ') : 'Chưa có thông tin phân loại';
}
