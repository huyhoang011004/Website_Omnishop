import { Type } from 'class-transformer';
import { IsIn, IsInt, IsMongoId, IsOptional, IsString, Max, Min } from 'class-validator';

export class PaginationQueryDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number;
}

export class GetLowStockQueryDto extends PaginationQueryDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  threshold?: number;

  @IsOptional()
  @IsString()
  category?: string;
}

export class GetOutOfStockQueryDto extends PaginationQueryDto {
  @IsOptional()
  @IsString()
  category?: string;
}

export type BranchStockFilter = 'all' | 'low-stock' | 'out-of-stock';

export class GetProductsByBranchQueryDto extends PaginationQueryDto {
  @IsMongoId({ message: 'branchId không hợp lệ' })
  branchId!: string;

  @IsOptional()
  @IsString()
  category?: string;

  @IsOptional()
  @IsIn(['all', 'low-stock', 'out-of-stock'])
  stockFilter?: BranchStockFilter;
}

export class GetStockReceiptsQueryDto extends PaginationQueryDto {
  @IsOptional()
  @IsMongoId({ message: 'branch không hợp lệ' })
  branch?: string;

  @IsOptional()
  @IsMongoId({ message: 'product không hợp lệ' })
  product?: string;
}
