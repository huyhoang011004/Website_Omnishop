import { Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsDefined,
  IsEnum,
  IsInt,
  IsMongoId,
  IsNotEmpty,
  IsOptional,
  IsString,
  Max,
  Min,
  ValidateNested,
} from 'class-validator';
import { OrderStatus, PaymentMethod } from '../schemas/order.schema';

export class ShippingAddressDto {
  @IsString()
  @IsNotEmpty({ message: 'Vui lòng nhập họ tên người nhận' })
  fullName!: string;

  @IsString()
  @IsNotEmpty({ message: 'Vui lòng nhập số điện thoại nhận hàng' })
  phone!: string;

  @IsString()
  @IsNotEmpty({ message: 'Vui lòng chọn Tỉnh/Thành' })
  province!: string;

  @IsString()
  @IsNotEmpty({ message: 'Vui lòng chọn Quận/Huyện' })
  district!: string;

  @IsString()
  @IsNotEmpty({ message: 'Vui lòng chọn Phường/Xã' })
  ward!: string;

  @IsString()
  @IsNotEmpty({ message: 'Vui lòng nhập địa chỉ chi tiết' })
  streetAddress!: string;
}

export class OrderItemInputDto {
  @IsMongoId({ message: 'ID sản phẩm không hợp lệ' })
  product!: string;

  @IsOptional()
  @IsMongoId({ message: 'ID phiên bản không hợp lệ' })
  variantId?: string;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  qty!: number;
}

export class CreateOrderDto {
  @IsArray()
  @ArrayMinSize(1, { message: 'Đơn hàng trống' })
  @ValidateNested({ each: true })
  @Type(() => OrderItemInputDto)
  orderItems!: OrderItemInputDto[];

  @IsDefined({ message: 'Vui lòng cung cấp thông tin nhận hàng' })
  @ValidateNested()
  @Type(() => ShippingAddressDto)
  shippingAddress!: ShippingAddressDto;

  @IsEnum(PaymentMethod, { message: 'Phương thức thanh toán không hợp lệ' })
  paymentMethod!: PaymentMethod;

  @IsOptional()
  @IsMongoId({ message: 'Mã chi nhánh không hợp lệ' })
  branchId?: string;

  @IsOptional()
  @IsString()
  appliedVoucher?: string;

  @IsOptional()
  @IsBoolean()
  useTradeIn?: boolean;
}

export class CheckoutPreviewDto {
  @IsArray()
  @ArrayMinSize(1, { message: 'Không có sản phẩm nào để thanh toán' })
  @ValidateNested({ each: true })
  @Type(() => OrderItemInputDto)
  orderItems!: OrderItemInputDto[];
}

export class UpdateOrderStatusDto {
  @IsEnum([OrderStatus.PICKUP, OrderStatus.SHIPPING, OrderStatus.DELIVERED], {
    message: 'Trạng thái đơn hàng không hợp lệ',
  })
  status!: OrderStatus.PICKUP | OrderStatus.SHIPPING | OrderStatus.DELIVERED;
}

export class QueryOrdersDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number = 1;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number = 20;

  @IsOptional()
  @IsString()
  status?: string;

  @IsOptional()
  @IsMongoId()
  branchId?: string;
}

export class TrackOrderDto {
  @IsMongoId({ message: 'Mã đơn hàng không đúng định dạng' })
  orderId!: string;

  @IsString()
  @IsNotEmpty({ message: 'Vui lòng cung cấp số điện thoại' })
  phone!: string;
}

export class MarkOrderPaidDto {
  @IsOptional()
  @IsString()
  id?: string;

  @IsOptional()
  @IsString()
  status?: string;

  @IsOptional()
  @IsString()
  update_time?: string;

  @IsOptional()
  @IsString()
  email_address?: string;
}

export class ReturnOrderDto {
  @IsOptional()
  @IsString()
  reason?: string;

  @IsOptional()
  images?: string[] | string;

  @IsOptional()
  videos?: string[] | string;
}
