import { IsNotEmpty, IsString, MaxLength } from 'class-validator';

export class SendMessageDto {
  @IsString() @IsNotEmpty({ message: 'Write a message first.' }) @MaxLength(2000, { message: 'A message can have at most 2000 characters.' })
  text: string;
}
