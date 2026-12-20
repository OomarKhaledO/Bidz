import { IsNotEmpty, IsString } from 'class-validator';

// Sent by the Offers service when a seller accepts an offer.
export class OpenConversationDto {
  @IsString() @IsNotEmpty() offerId: string;
  @IsString() @IsNotEmpty() listingId: string;
  @IsString() @IsNotEmpty() buyerId: string;
  @IsString() @IsNotEmpty() sellerId: string;
}
