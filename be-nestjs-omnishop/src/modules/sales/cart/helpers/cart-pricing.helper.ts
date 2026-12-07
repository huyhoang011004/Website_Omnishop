import { BadRequestException } from '@nestjs/common';
import { Types } from 'mongoose';
import { getVnHour, getVnNow } from '../../../../common/utils/vn-date.helper';
import { FlashSaleRepository } from '../../../catalog/flash-sale/repositories/flash-sale.repository';
import { ProductVariant } from '../../../catalog/product/schemas/product.schema';
import { CartDocument } from '../schemas/cart.schema';

export function formatSelectedStorage(variant: ProductVariant): string {
  if (variant.ram && variant.rom) {
    return `${variant.ram}/${variant.rom}`;
  }
  return '';
}

export function extractSelectedAttributes(variant: ProductVariant): Record<string, string> {
  if (variant.attributes && Object.keys(variant.attributes).length > 0) {
    return { ...variant.attributes };
  }
  const attrs: Record<string, string> = {};
  if (variant.color) attrs['Màu sắc'] = variant.color;
  if (variant.ram) attrs['RAM'] = variant.ram;
  if (variant.rom) attrs['ROM'] = variant.rom;
  return attrs;
}

export async function buildActiveFlashSalePriceMap(
  flashSaleRepository: FlashSaleRepository,
): Promise<Map<string, number>> {
  const now = getVnNow();
  const currentHour = getVnHour(now);
  const activeSale = await flashSaleRepository.findActiveSale(now);
  const priceMap = new Map<string, number>();

  if (!activeSale) {
    return priceMap;
  }

  const activeSlot = activeSale.timeSlots.find(
    (slot) => currentHour >= slot && currentHour < slot + activeSale.duration / 60,
  );
  if (activeSlot === undefined) {
    return priceMap;
  }

  for (const fsItem of activeSale.products) {
    const prodObj = fsItem.product as unknown as { _id?: Types.ObjectId } | Types.ObjectId;
    const prodId =
      prodObj && typeof prodObj === 'object' && '_id' in prodObj && prodObj._id
        ? String(prodObj._id)
        : String(fsItem.product);
    if (fsItem.flashSalePrice) {
      priceMap.set(prodId, fsItem.flashSalePrice);
    }
  }

  return priceMap;
}

export async function hydrateCartStock(
  cartRepository: {
    getStockMaps: (
      productIds: string[],
      skus: string[],
    ) => Promise<{ productStockMap: Record<string, number>; skuStockMap: Record<string, number> }>;
  },
  savedCart: unknown,
): Promise<Record<string, unknown>> {
  const cartObj = savedCart as {
    items: Array<{
      product?: {
        _id?: Types.ObjectId;
        variants?: Array<ProductVariant & { stock?: number }>;
        totalStock?: number;
      };
    }>;
  };

  const productIds = new Set<string>();
  const skus = new Set<string>();
  for (const item of cartObj.items) {
    if (item.product?._id) productIds.add(String(item.product._id));
    for (const v of item.product?.variants ?? []) {
      if (v.sku) skus.add(v.sku);
    }
  }

  const { productStockMap, skuStockMap } = await cartRepository.getStockMaps(
    Array.from(productIds),
    Array.from(skus),
  );

  for (const item of cartObj.items) {
    if (!item.product) continue;
    for (const v of item.product.variants ?? []) {
      v.stock = skuStockMap[v.sku] ?? 0;
    }
    item.product.totalStock = productStockMap[String(item.product._id)] ?? 0;
  }

  return cartObj as unknown as Record<string, unknown>;
}

export function applyCartVariantMutation(params: {
  cartDoc: CartDocument;
  productId: string;
  itemIndex: number;
  newVariantId: string;
  newVariant: ProductVariant;
  quantity: number;
  actualStock: number;
  resolvedPrice: number;
}): void {
  const { cartDoc, productId, itemIndex, newVariantId, newVariant, quantity, actualStock, resolvedPrice } =
    params;
  const existingNewIndex = cartDoc.items.findIndex(
    (item) => String(item.product) === productId && String(item.variantId) === newVariantId,
  );

  if (existingNewIndex > -1 && existingNewIndex !== itemIndex) {
    const totalQty = cartDoc.items[existingNewIndex].quantity + quantity;
    if (actualStock < totalQty) {
      throw new BadRequestException('Vượt quá số lượng tồn kho khi gộp phân loại');
    }
    cartDoc.items[existingNewIndex].quantity = totalQty;
    cartDoc.items[existingNewIndex].price = resolvedPrice;
    cartDoc.items.splice(itemIndex, 1);
    return;
  }

  if (actualStock < quantity) {
    throw new BadRequestException('Vượt quá số lượng tồn kho');
  }
  cartDoc.items[itemIndex].variantId = new Types.ObjectId(newVariantId);
  cartDoc.items[itemIndex].quantity = quantity;
  cartDoc.items[itemIndex].selectedColor = newVariant.color ?? '';
  cartDoc.items[itemIndex].selectedStorage = formatSelectedStorage(newVariant);
  cartDoc.items[itemIndex].selectedAttributes = extractSelectedAttributes(newVariant);
  cartDoc.items[itemIndex].price = resolvedPrice;
}
