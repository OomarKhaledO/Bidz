import { Transform } from 'class-transformer';
import { IsNotEmpty, IsString } from 'class-validator';

// Removes the spaces at the start and the end of a text.
function trimText(params: { value: unknown }): unknown {
  if (typeof params.value === 'string') {
    return params.value.trim();
  }
  return params.value;
}

// The body of POST /reports.
export class CreateReportDto {
  @Transform(trimText)
  @IsString({ message: 'listingId is required.' })
  @IsNotEmpty({ message: 'listingId is required.' })
  listingId!: string;

  @Transform(trimText)
  @IsString({ message: 'Write a reason for the report.' })
  @IsNotEmpty({ message: 'Write a reason for the report.' })
  reason!: string;
}
