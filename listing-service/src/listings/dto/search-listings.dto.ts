import { Transform } from 'class-transformer';
import { IsIn, IsInt, IsOptional, IsString, Min } from 'class-validator';

export class SearchListingsDto {
  @IsOptional() @IsString() q?: string;
  @IsOptional() @IsString() category?: string;
  @IsOptional() @IsString() condition?: string;
  @IsOptional() @IsString() location?: string;

  @IsOptional() @Transform(({ value }) => (value === undefined ? undefined : Number(value))) @IsInt({ message: 'maxPriceCents must be a number.' }) @Min(0)
  maxPriceCents?: number;

  @IsOptional() @IsIn(['featured', 'price-asc', 'price-desc', 'offers'], { message: 'Unknown sort.' })
  sort?: string;
}
