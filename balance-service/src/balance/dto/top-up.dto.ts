import { IsIn } from 'class-validator';

export class TopUpDto {
  // The frontend only offers these three packs. There is no real payment.
  @IsIn([5, 10, 25], { message: 'Choose a pack of 5, 10 or 25 credits.' })
  amount: number;
}
