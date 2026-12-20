import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Deal, DealSchema, Review, ReviewSchema } from './deal.schema';
import { DealsController, ReviewsController } from './deals.controller';
import { DealsService } from './deals.service';

@Module({
  imports: [MongooseModule.forFeature([
    { name: Deal.name, schema: DealSchema },
    { name: Review.name, schema: ReviewSchema },
  ])],
  controllers: [DealsController, ReviewsController],
  providers: [DealsService],
})
export class DealsModule {}
