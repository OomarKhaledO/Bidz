import { IsNotEmpty, IsOptional, IsString } from 'class-validator';

// Sent by the other services (Offers, Deal, Administration).
export class CreateNotificationDto {
  @IsString() @IsNotEmpty({ message: 'userId is required.' })
  userId: string;

  @IsString() @IsNotEmpty({ message: 'title is required.' })
  title: string;

  @IsOptional() @IsString()
  detail?: string;

  @IsOptional() @IsString()
  link?: string;
}
