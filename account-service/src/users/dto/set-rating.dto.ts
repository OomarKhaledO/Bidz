import { IsNumber, Max, Min } from 'class-validator';

// Sent by the Deal service after it saves a review.
export class SetRatingDto {
  @IsNumber({}, { message: 'Rating must be a number.' })
  @Min(0) @Max(5)
  rating: number;

  @IsNumber({}, { message: 'reviewCount must be a number.' })
  @Min(0)
  reviewCount: number;
}
