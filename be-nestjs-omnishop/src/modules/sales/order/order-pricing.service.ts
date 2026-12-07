import { BadRequestException, Inject, Injectable, NotFoundException, Optional } from '@nestjs/common';
import { ClientSession, Types } from 'mongoose';
import { getVnHour, getVnNow } from '../../../common/utils/vn-date.helper';
import { Account, MembershipLevel } from '../../auth-user/account/schemas/account.schema';
import { FlashSaleRepository } from '../../catalog/flash-sale/repositories/flash-sale.repository';
import { ProductRepository } from '../../catalog/product/repositories/product.repository';
import { Product, ProductVariant } from '../../catalog/product/schemas/product.schema';
import { STORE_SETTINGS_READER } from '../../settings/schemas/store-setting.schema';
import type { SettingsService } from '../../settings/settings.service';
import { extractSelectedAttributes } from '../cart/helpers/cart-pricing.helper';
import { VoucherCalculatorService } from '../voucher/voucher-calculator.service';
import { OrderItemInputDto } from './dto/order.dto';
import { OrderItem } from './schemas/order.schema';

const FREE_SHIPPING_THRESHOLD = 2_000_000;
const STANDARD_SHIPPING_FEE = 30_000;

export interface PricedOrderItem extends OrderItem {
  flashSaleId?: Types.ObjectId;
  flashSaleStock?: number;
}

export interface OrderPricingResult {
  orderItems: PricedOrderItem[];
  itemsPrice: number;
  discountDMember: number;
  tradeInBonus: number;
  discountVoucher: number;
  appliedVoucher: string | null;
  voucherMaxUsagePerUser?: number;
  shippingPrice: number;
  totalPrice: number;
  activeFlashSaleId: Types.ObjectId | null;
}

function getMemberDiscountRate(level?: MembershipLevel): number {
  switch (level) {
    case MembershipLevel.DIAMOND:
      return 3;
    case MembershipLevel.GOLD:
      return 2;
    case MembershipLevel.SILVER:
      return 1;
    default:
      return 0;
  }
}

@Injectable()
export class OrderPricingService {
  constructor(
    private readonly productRepository: ProductRepository,
    private readonly flashSaleRepository: FlashSaleRepository,
    private readonly voucherCalculatorService: VoucherCalculatorService,
    @Optional() @Inject(STORE_SETTINGS_READER) private readonly settingsService?: SettingsService,
  ) {}

  async calculateOrderPricing(params: {
    items: OrderItemInputDto[];
    user?: Pick<Account, '_id' | 'membershipLevel'>;
    appliedVoucher?: string;
    useTradeIn?: boolean;
    session?: ClientSession;
  }): Promise<OrderPricingResult> {
    if (!params.items || params.items.length === 0) {
      throw new BadRequestException('Đơn hàng trống');
    }

    const now = getVnNow();
    const currentHour = getVnHour(now);
    const activeSale = await this.flashSaleRepository.findActiveSale(now);

    let activeFlashSaleId: Types.ObjectId | null = null;
    const flashSaleMap = new Map<string, { price: number; stock: number }>();

    if (activeSale) {
      const activeSlot = activeSale.timeSlots.find(
        (slot) => currentHour >= slot && currentHour < slot + activeSale.duration / 60,
      );
      if (activeSlot !== undefined) {
        activeFlashSaleId = activeSale._id;
        for (const fsItem of activeSale.products) {
          const prodObj = fsItem.product as unknown as { _id?: Types.ObjectId } | Types.ObjectId;
          const prodId =
            prodObj && typeof prodObj === 'object' && '_id' in prodObj && prodObj._id
              ? String(prodObj._id)
              : String(fsItem.product);
          if (fsItem.flashSalePrice) {
            flashSaleMap.set(prodId, {
              price: fsItem.flashSalePrice,
              stock: fsItem.flashSaleStock ?? 0,
            });
          }
        }
      }
    }

    let itemsPrice = 0;
    let tradeInBonus = 0;
    let discountDMember = 0;
    const isMember =
      params.user?.membershipLevel && params.user.membershipLevel !== MembershipLevel.STANDARD;
    const orderItems: PricedOrderItem[] = [];

    for (const item of params.items) {
      const product = await this.productRepository.findById(item.product);
      if (!product || product.isActive === false) {
        throw new NotFoundException(`Không tìm thấy sản phẩm trong hệ thống!`);
      }

      const variant = this.resolveVariant(product, item.variantId);
      const fallbackVariant = product.variants?.[0];
      const sku = variant?.sku ?? fallbackVariant?.sku;
      if (!sku) {
        throw new BadRequestException(`Sản phẩm "${product.name}" không có mã phân loại SKU hợp lệ!`);
      }

      const flashInfo = flashSaleMap.get(String(product._id));
      const basePrice = variant
        ? (variant.salePrice ?? variant.price ?? 0)
        : (fallbackVariant?.salePrice ?? fallbackVariant?.price ?? 0);
      const unitPrice = flashInfo?.price ?? basePrice;

      itemsPrice += unitPrice * item.qty;
      if (isMember) {
        const tierRate = getMemberDiscountRate(params.user?.membershipLevel);
        const rate =
          product.discountDMember === 0
            ? 0
            : Math.max(product.discountDMember ?? 0, tierRate);
        discountDMember += Math.round((unitPrice * item.qty * rate) / 100);
      }
      if (params.useTradeIn && product.tradeInBonus) {
        tradeInBonus += product.tradeInBonus * item.qty;
      }

      orderItems.push({
        product: product._id,
        variantId: item.variantId ? new Types.ObjectId(item.variantId) : null,
        name: product.name,
        qty: item.qty,
        image: variant?.variantImage || product.images?.[0]?.url || '',
        price: unitPrice,
        importPrice: variant?.importPrice ?? fallbackVariant?.importPrice ?? 0,
        selectedColor: variant?.color ?? '',
        selectedStorage:
          variant?.ram && variant?.rom ? `${variant.ram}/${variant.rom}` : '',
        selectedAttributes: variant ? extractSelectedAttributes(variant) : {},
        sku,
        flashSaleId: flashInfo !== undefined && activeFlashSaleId ? activeFlashSaleId : undefined,
        flashSaleStock: flashInfo?.stock,
      });
    }

    let discountVoucher = 0;
    let normalizedVoucher: string | null = null;
    let voucherMaxUsagePerUser: number | undefined;
    if (params.appliedVoucher && params.appliedVoucher.trim() && params.user?._id) {
      const voucherRes = await this.voucherCalculatorService.calculateDiscount(
        params.appliedVoucher,
        itemsPrice,
        String(params.user._id),
        params.session,
      );
      if (voucherRes.reason) {
        throw new BadRequestException(voucherRes.reason);
      }
      discountVoucher = voucherRes.discount;
      normalizedVoucher = voucherRes.voucher?.code ?? params.appliedVoucher.trim().toUpperCase();
      voucherMaxUsagePerUser = voucherRes.voucher?.maxUsagePerUser;
    }

    let freeShippingThreshold = FREE_SHIPPING_THRESHOLD;
    let defaultShippingFee = STANDARD_SHIPPING_FEE;
    if (this.settingsService) {
      try {
        const settings = await this.settingsService.getPublicSettings();
        freeShippingThreshold = settings.freeShippingThreshold;
        defaultShippingFee = settings.defaultShippingFee;
      } catch {
        // Fallback mặc định nếu không đọc được StoreSettings
      }
    }

    const shippingPrice =
      freeShippingThreshold === 0 || itemsPrice >= freeShippingThreshold ? 0 : defaultShippingFee;
    const totalDiscount = discountDMember + tradeInBonus + discountVoucher;
    const totalPrice = Math.max(0, itemsPrice + shippingPrice - totalDiscount);

    return {
      orderItems,
      itemsPrice,
      discountDMember,
      tradeInBonus,
      discountVoucher,
      appliedVoucher: normalizedVoucher,
      voucherMaxUsagePerUser,
      shippingPrice,
      totalPrice,
      activeFlashSaleId,
    };
  }

  private resolveVariant(product: Product, variantId?: string): ProductVariant | null {
    if (!variantId) {
      return null;
    }
    const found = product.variants.find((v) => String(v._id) === String(variantId));
    if (!found) {
      throw new NotFoundException('Không tìm thấy phiên bản phân loại sản phẩm!');
    }
    return found;
  }
}
