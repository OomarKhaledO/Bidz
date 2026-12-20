import { IsInt, IsNotEmpty, IsOptional, IsString, Min } from 'class-validator';

// Body of the calls other services make: grant, spend, refund, earn.
export class InternalChangeDto {
  @IsString() @IsNotEmpty({ message: 'userId is required.' })
  userId: string;

  @IsInt({ message: 'amount must be a whole number.' }) @Min(1, { message: 'amount must be at least 1.' })
  amount: number;

  @IsOptional() @IsString()
  label?: string;
}
