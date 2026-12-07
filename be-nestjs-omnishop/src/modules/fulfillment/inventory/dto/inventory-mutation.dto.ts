import { Type } from 'class-transformer';
import { IsInt, IsMongoId, IsNotEmpty, IsOptional, IsString, Min } from 'class-validator';

export class UpdateThresholdDto {
  @IsNotEmpty({ message: 'Vui lòng cung cấp giá trị ngưỡng (threshold)' })
  @Type(() => Number)
  @IsInt({ message: 'Ngưỡng phải là số nguyên' })
  @Min(0, { message: 'Ngưỡng không được âm' })
  threshold!: number;
}

export class UpdateProductStockDto {
  @IsMongoId({ message: 'productId không hợp lệ' })
  productId!: string;

  @IsNotEmpty({ message: 'Vui lòng cung cấp variantIndex' })
  @Type(() => Number)
  @IsInt()
  @Min(0)
  variantIndex!: number;

  @IsMongoId({ message: 'branchId không hợp lệ' })
  branchId!: string;

  @IsNotEmpty({ message: 'Vui lòng cung cấp newStock' })
  @Type(() => Number)
  @IsInt()
  @Min(0, { message: 'Số lượng tồn kho không được âm' })
  newStock!: number;
}

export class CreateStockReceiptDto {
  @IsMongoId({ message: 'productId không hợp lệ' })
  productId!: string;

  @IsNotEmpty({ message: 'Vui lòng cung cấp variantIndex' })
  @Type(() => Number)
  @IsInt()
  @Min(0)
  variantIndex!: number;

  @IsMongoId({ message: 'branchId không hợp lệ' })
  branchId!: string;

  @IsNotEmpty({ message: 'Vui lòng cung cấp quantity' })
  @Type(() => Number)
  @IsInt()
  @Min(1, { message: 'Số lượng phải lớn hơn 0' })
  quantity!: number;

  @IsOptional()
  @IsString()
  notes?: string;
}
