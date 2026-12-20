import { IsNotEmpty, IsString } from 'class-validator';

// Body of the signed webhook the Deal service sends when both sides confirmed.
export class DealCompletedDto {
  @IsString() @IsNotEmpty()
  offerId: string;
}
