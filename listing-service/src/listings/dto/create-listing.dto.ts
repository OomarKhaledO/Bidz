import { ArrayMaxSize, IsArray, IsIn, IsInt, IsNotEmpty, IsOptional, IsString, Min } from 'class-validator';
import { CATEGORIES, CONDITIONS } from '../listing.constants';

export class CreateListingDto {
  @IsString() @IsNotEmpty({ message: 'Title is required.' })
  title: string;

  @IsIn(CATEGORIES, { message: 'Pick one of the listed categories.' })
  category: string;

  @IsIn(CONDITIONS, { message: 'Pick one of the listed conditions.' })
  condition: string;

  @IsInt({ message: 'Price must be a whole number of cents.' })
  @Min(1, { message: 'Price must be greater than 0.' })
  priceCents: number;

  @IsString() @IsNotEmpty({ message: 'Location is required.' })
  location: string;

  @IsOptional() @IsString()
  summary?: string;

  @IsOptional() @IsString()
  history?: string;

  @IsOptional() @IsArray() @ArrayMaxSize(10) @IsString({ each: true })
  images?: string[];
}
