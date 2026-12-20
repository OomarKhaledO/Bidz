import { IsInt, IsNotEmpty, IsOptional, IsString, Min } from 'class-validator';

// Sent by the Offers service when a seller accepts an offer.
export class CreateDealDto {
  @IsString() @IsNotEmpty() offerId: string;
  @IsString() @IsNotEmpty() listingId: string;
  @IsString() @IsNotEmpty() buyerId: string;
  @IsString() @IsNotEmpty() sellerId: string;
  @IsInt() @Min(1) amountCents: number;
  @IsOptional() @IsString() listingTitle?: string;
}
