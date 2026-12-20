import { IsString, MaxLength } from 'class-validator';

export class UpdateMeDto {
  @IsString({ message: 'Bio must be text.' })
  @MaxLength(500, { message: 'Bio can be at most 500 characters.' })
  bio: string;
}
