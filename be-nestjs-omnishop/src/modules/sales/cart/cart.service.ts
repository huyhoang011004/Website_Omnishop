import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { Types } from 'mongoose';
import { FlashSaleRepository } from '../../catalog/flash-sale/repositories/flash-sale.repository';
import { ProductRepository } from '../../catalog/product/repositories/product.repository';
import { ProductVariant } from '../../catalog/product/schemas/product.schema';
import { VoucherCalculatorService } from '../voucher/voucher-calculator.service';
import { AddToCartDto, ApplyVoucherDto, ChangeVariantDto, UpdateCartItemDto } from './dto/cart.dto';
import {
  applyCartVariantMutation,
  buildActiveFlashSalePriceMap,
  extractSelectedAttributes,
  formatSelectedStorage,
  hydrateCartStock,
} from './helpers/cart-pricing.helper';
import { CartRepository } from './repositories/cart.repository';
import { Cart } from './schemas/cart.schema';

@Injectable()
export class CartService {
  constructor(
    private readonly cartRepository: CartRepository,
    private readonly productRepository: ProductRepository,
    private readonly flashSaleRepository: FlashSaleRepository,
    private readonly voucherCalculatorService: VoucherCalculatorService,
  ) {}

  async addToCart(userId: string, dto: AddToCartDto): Promise<Cart> {
    const product = await this.productRepository.findById(dto.productId);
    if (!product || product.isActive === false) {
      throw new NotFoundException('Sản phẩm không tồn tại');
    }

    const variant = product.variants.find((v) => String(v._id) === dto.variantId);
    if (!variant) {
      throw new NotFoundException('Phiên bản không hợp lệ');
    }

    const actualStock = await this.cartRepository.getTotalStockBySku(variant.sku);
    if (actualStock < dto.quantity) {
      throw new BadRequestException(`Rất tiếc, phiên bản này chỉ còn ${actualStock} sản phẩm`);
    }

    const flashSalePrices = await buildActiveFlashSalePriceMap(this.flashSaleRepository);
    const price = flashSalePrices.get(String(product._id)) ?? variant.salePrice ?? variant.price;

    const cartDoc = await this.cartRepository.findDocByUserId(userId);
    const nextItem = {
      product: new Types.ObjectId(dto.productId),
      variantId: new Types.ObjectId(dto.variantId),
      quantity: dto.quantity,
      selectedColor: variant.color ?? '',
      selectedStorage: formatSelectedStorage(variant),
      selectedAttributes: extractSelectedAttributes(variant),
      price,
    };
    if (!cartDoc) {
      return this.cartRepository.createForUser(userId, [nextItem]);
    }

    const itemIndex = cartDoc.items.findIndex(
      (item) => String(item.product) === dto.productId && String(item.variantId) === dto.variantId,
    );

    if (itemIndex > -1) {
      const newQty = cartDoc.items[itemIndex].quantity + dto.quantity;
      if (actualStock < newQty) {
        throw new BadRequestException('Vượt quá số lượng tồn kho cho phép');
      }
      cartDoc.items[itemIndex].quantity = newQty;
      cartDoc.items[itemIndex].price = price;
    } else {
      cartDoc.items.push(nextItem);
    }

    return this.cartRepository.saveCartDoc(cartDoc);
  }

  async updateCartItem(userId: string, dto: UpdateCartItemDto): Promise<Cart> {
    const cartDoc = await this.cartRepository.findDocByUserId(userId);
    if (!cartDoc) {
      throw new NotFoundException('Giỏ hàng trống');
    }

    const itemIndex = cartDoc.items.findIndex(
      (item) => String(item.product) === dto.productId && String(item.variantId) === dto.variantId,
    );
    if (itemIndex === -1) {
      throw new NotFoundException('Không tìm thấy phiên bản này trong giỏ');
    }

    const product = await this.productRepository.findById(dto.productId);
    if (!product || product.isActive === false) {
      throw new NotFoundException('Sản phẩm không tồn tại');
    }

    const variant = product.variants.find((v) => String(v._id) === dto.variantId);
    if (!variant) {
      throw new NotFoundException('Phiên bản không tồn tại');
    }

    const actualStock = await this.cartRepository.getTotalStockBySku(variant.sku);
    if (actualStock < dto.quantity) {
      throw new BadRequestException('Số lượng yêu cầu vượt quá tồn kho');
    }

    cartDoc.items[itemIndex].quantity = dto.quantity;
    return this.cartRepository.saveCartDoc(cartDoc);
  }

  async removeFromCart(userId: string, productId: string, variantId: string): Promise<Cart> {
    const cartDoc = await this.cartRepository.findDocByUserId(userId);
    if (!cartDoc) {
      throw new NotFoundException('Giỏ hàng không tồn tại');
    }

    cartDoc.items = cartDoc.items.filter(
      (item) => !(String(item.product) === productId && String(item.variantId) === variantId),
    );
    return this.cartRepository.saveCartDoc(cartDoc);
  }

  async getCart(userId: string): Promise<Record<string, unknown>> {
    const cartDoc = await this.cartRepository.findDocPopulatedByUserId(userId);
    if (!cartDoc) {
      return {
        items: [],
        totalPrice: 0,
        discountAmount: 0,
        finalPrice: 0,
        appliedVoucher: null,
      };
    }

    if (cartDoc.items.length === 0) {
      cartDoc.appliedVoucher = null;
      cartDoc.discountAmount = 0;
      cartDoc.finalPrice = 0;
      return (await this.cartRepository.saveCartDoc(cartDoc)) as unknown as Record<string, unknown>;
    }

    const flashSalePrices = await buildActiveFlashSalePriceMap(this.flashSaleRepository);
    for (const item of cartDoc.items) {
      const prod = item.product as unknown as { _id?: Types.ObjectId; variants?: ProductVariant[] };
      if (!prod?.variants) continue;
      const variant = prod.variants.find((v) => String(v._id) === String(item.variantId));
      if (!variant) continue;

      const currentPrice =
        flashSalePrices.get(String(prod._id)) ?? variant.salePrice ?? variant.price ?? 0;
      item.price = currentPrice;
    }

    const subTotal = cartDoc.items.reduce((sum, i) => sum + i.price * i.quantity, 0);
    if (cartDoc.appliedVoucher) {
      const { discount, reason } = await this.voucherCalculatorService.calculateDiscount(
        cartDoc.appliedVoucher,
        subTotal,
        userId,
      );
      if (reason) {
        cartDoc.appliedVoucher = null;
        cartDoc.discountAmount = 0;
      } else {
        cartDoc.discountAmount = discount;
      }
    } else {
      cartDoc.discountAmount = 0;
    }

    const saved = await this.cartRepository.saveCartDoc(cartDoc);
    return hydrateCartStock(this.cartRepository, saved);
  }

  async applyVoucher(userId: string, dto: ApplyVoucherDto) {
    const cartDoc = await this.cartRepository.findDocByUserId(userId);
    if (!cartDoc || cartDoc.items.length === 0) {
      throw new BadRequestException('Giỏ hàng trống');
    }

    const subTotal = cartDoc.items.reduce((sum, item) => sum + item.price * item.quantity, 0);
    const { discount, reason, voucher } = await this.voucherCalculatorService.calculateDiscount(
      dto.voucherCode,
      subTotal,
      userId,
    );

    if (reason || !voucher) {
      throw new BadRequestException(reason || 'Mã không tồn tại hoặc hết hạn');
    }

    cartDoc.appliedVoucher = voucher.code;
    cartDoc.discountAmount = discount;
    await this.cartRepository.saveCartDoc(cartDoc);

    return {
      success: true,
      message: 'Áp dụng mã thành công',
      data: {
        voucherCode: voucher.code,
        subTotal,
        discountAmount: discount,
        finalPrice: Math.max(0, subTotal - discount),
      },
    };
  }

  async changeCartItemVariant(userId: string, dto: ChangeVariantDto): Promise<Cart> {
    const cartDoc = await this.cartRepository.findDocByUserId(userId);
    if (!cartDoc) {
      throw new NotFoundException('Giỏ hàng không tồn tại');
    }

    const product = await this.productRepository.findById(dto.productId);
    if (!product || product.isActive === false) {
      throw new NotFoundException('Sản phẩm không tồn tại');
    }

    const newVariant = product.variants.find((v) => String(v._id) === dto.newVariantId);
    if (!newVariant) {
      throw new NotFoundException('Phân loại mới không hợp lệ');
    }

    const itemIndex = cartDoc.items.findIndex(
      (item) =>
        String(item.product) === dto.productId && String(item.variantId) === dto.oldVariantId,
    );
    if (itemIndex === -1) {
      throw new NotFoundException('Không tìm thấy sản phẩm cũ trong giỏ hàng');
    }

    const actualStock = await this.cartRepository.getTotalStockBySku(newVariant.sku);
    const flashSalePrices = await buildActiveFlashSalePriceMap(this.flashSaleRepository);
    const resolvedPrice =
      flashSalePrices.get(String(product._id)) ?? newVariant.salePrice ?? newVariant.price;

    applyCartVariantMutation({
      cartDoc,
      productId: dto.productId,
      itemIndex,
      newVariantId: dto.newVariantId,
      newVariant,
      quantity: dto.quantity,
      actualStock,
      resolvedPrice,
    });

    return this.cartRepository.saveCartDoc(cartDoc);
  }
}
