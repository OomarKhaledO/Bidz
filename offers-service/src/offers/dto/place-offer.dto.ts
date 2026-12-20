import { IsInt, IsNotEmpty, IsOptional, IsString, Min } from 'class-validator';

export class PlaceOfferDto {
  @IsString() @IsNotEmpty({ message: 'listingId is required.' })
  listingId: string;

  @IsInt({ message: 'The amount must be a whole number of cents.' })
  @Min(1, { message: 'The amount must be greater than 0.' })
  amountCents: number;

  @IsOptional() @IsString()
  message?: string;

  @IsOptional() @IsString()
  meetupNote?: string;
}
