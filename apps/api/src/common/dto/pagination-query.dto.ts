import { Type } from 'class-transformer';
import { IsInt, IsOptional, Max, Min } from 'class-validator';

/** Query phân trang dùng chung cho mọi endpoint list. */
export class PaginationQueryDto {
  @IsOptional()
  @Type(() => Number) // ép "2" (query string) -> number (enableImplicitConversion=false)
  @IsInt()
  @Min(1)
  page: number = 1;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit: number = 20;
}
