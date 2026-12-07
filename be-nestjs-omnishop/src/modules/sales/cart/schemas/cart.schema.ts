import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';

export type CartDocument = HydratedDocument<Cart>;

@Schema({ _id: false })
export class CartItem {
  @Prop({ type: Types.ObjectId, ref: 'Product', required: true })
  product!: Types.ObjectId;

  @Prop({ type: Types.ObjectId, required: true })
  variantId!: Types.ObjectId;

  @Prop({ type: Number, required: true, default: 1, min: 1 })
  quantity!: number;

  @Prop({ type: String, default: '' })
  selectedColor?: string;

  @Prop({ type: String, default: '' })
  selectedStorage?: string;

  @Prop({ type: Object, default: {} })
  selectedAttributes?: Record<string, string>;

  @Prop({ type: Number, required: true, min: 0 })
  price!: number;
}

export const CartItemSchema = SchemaFactory.createForClass(CartItem);

@Schema({
  collection: 'carts',
  timestamps: true,
})
export class Cart {
  _id!: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'Account', required: true, unique: true })
  user!: Types.ObjectId;

  @Prop({ type: [CartItemSchema], default: [] })
  items!: CartItem[];

  @Prop({ type: Number, default: 0, min: 0 })
  totalPrice!: number;

  @Prop({ type: String, default: null, uppercase: true })
  appliedVoucher!: string | null;

  @Prop({ type: Number, default: 0, min: 0 })
  discountAmount!: number;

  @Prop({ type: Number, default: 0, min: 0 })
  finalPrice!: number;

  createdAt?: Date;
  updatedAt?: Date;
}

export const CartSchema = SchemaFactory.createForClass(Cart);

export function recalculateCartTotals(cart: {
  items: Array<{ price?: number; quantity?: number }>;
  totalPrice: number;
  appliedVoucher: string | null;
  discountAmount: number;
  finalPrice: number;
}): void {
  const items = Array.isArray(cart.items) ? cart.items : [];
  cart.totalPrice = items.reduce(
    (sum, item) => sum + (item.price || 0) * (item.quantity || 0),
    0,
  );

  if (items.length === 0) {
    cart.appliedVoucher = null;
    cart.discountAmount = 0;
    cart.finalPrice = 0;
    return;
  }

  if (!cart.appliedVoucher) {
    cart.discountAmount = 0;
    cart.finalPrice = cart.totalPrice;
  } else {
    cart.finalPrice = Math.max(0, cart.totalPrice - (cart.discountAmount || 0));
  }
}

CartSchema.pre('save', function () {
  recalculateCartTotals(this);
});
