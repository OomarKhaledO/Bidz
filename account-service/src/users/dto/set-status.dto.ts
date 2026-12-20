import { IsIn } from 'class-validator';

export class SetStatusDto {
  @IsIn(['active', 'suspended'], { message: 'Status must be active or suspended.' })
  status: string;
}
