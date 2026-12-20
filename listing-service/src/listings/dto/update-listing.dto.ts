import { IsIn, IsInt, IsNotEmpty, IsOptional, IsString, Min } from 'class-validator';
import { CATEGORIES, CONDITIONS, STATUSES } from '../listing.constants';

// Every field is optional: send only what changes.
export class UpdateListingDto {
  @IsOptional() @IsString() @IsNotEmpty({ message: 'Title cannot be empty.' })
  title?: string;

  @IsOptional() @IsInt({ message: 'Price must be a whole number of cents.' }) @Min(1, { message: 'Price must be greater than 0.' })
  priceCents?: number;

  @IsOptional() @IsString()
  summary?: string;

  @IsOptional() @IsIn(CONDITIONS, { message: 'Pick one of the listed conditions.' })
  condition?: string;

  @IsOptional() @IsIn(CATEGORIES, { message: 'Pick one of the listed categories.' })
  category?: string;

  @IsOptional() @IsString() @IsNotEmpty({ message: 'Location cannot be empty.' })
  location?: string;

  @IsOptional() @IsIn(STATUSES, { message: 'Status must be active, sold or removed.' })
  status?: string;
}
