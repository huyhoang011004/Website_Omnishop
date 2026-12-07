import { Type } from 'class-transformer';
import { IsInt, IsMongoId, IsNotEmpty, IsString, Min } from 'class-validator';

export class AddToCartDto {
  @IsMongoId({ message: 'productId không hợp lệ' })
  productId!: string;

  @IsMongoId({ message: 'variantId không hợp lệ' })
  variantId!: string;

  @Type(() => Number)
  @IsInt({ message: 'Số lượng phải là số nguyên' })
  @Min(1, { message: 'Số lượng phải lớn hơn 0' })
  quantity!: number;
}

export class UpdateCartItemDto {
  @IsMongoId({ message: 'productId không hợp lệ' })
  productId!: string;

  @IsMongoId({ message: 'variantId không hợp lệ' })
  variantId!: string;

  @Type(() => Number)
  @IsInt({ message: 'Số lượng phải là số nguyên' })
  @Min(1, { message: 'Số lượng phải lớn hơn 0' })
  quantity!: number;
}

export class ChangeVariantDto {
  @IsMongoId({ message: 'productId không hợp lệ' })
  productId!: string;

  @IsMongoId({ message: 'oldVariantId không hợp lệ' })
  oldVariantId!: string;

  @IsMongoId({ message: 'newVariantId không hợp lệ' })
  newVariantId!: string;

  @Type(() => Number)
  @IsInt({ message: 'Số lượng phải là số nguyên' })
  @Min(1, { message: 'Số lượng phải lớn hơn 0' })
  quantity!: number;
}

export class ApplyVoucherDto {
  @IsString()
  @IsNotEmpty({ message: 'Mã giảm giá không được để trống' })
  voucherCode!: string;
}
