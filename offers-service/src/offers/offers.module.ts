import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Offer, OfferSchema } from './offer.schema';
import { OffersController } from './offers.controller';
import { OffersService } from './offers.service';
import { WebhookSignatureGuard } from './webhook-signature.guard';

@Module({
  imports: [MongooseModule.forFeature([{ name: Offer.name, schema: OfferSchema }])],
  controllers: [OffersController],
  providers: [OffersService, WebhookSignatureGuard],
})
export class OffersModule {}
