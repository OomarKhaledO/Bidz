import { IsInt, IsOptional, IsString, Max, Min } from 'class-validator';

export class CreateReviewDto {
  @IsInt({ message: 'The rating must be a whole number from 1 to 5.' })
  @Min(1, { message: 'The rating must be from 1 to 5.' })
  @Max(5, { message: 'The rating must be from 1 to 5.' })
  rating: number;

  @IsOptional() @IsString()
  comment?: string;
}
