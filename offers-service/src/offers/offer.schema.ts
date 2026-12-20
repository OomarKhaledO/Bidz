import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type OfferDocument = HydratedDocument<Offer>;

@Schema({ timestamps: true })
export class Offer {
  @Prop({ required: true, index: true }) listingId: string;
  @Prop({ required: true, index: true }) buyerId: string;
  @Prop({ required: true, index: true }) sellerId: string;
  @Prop({ required: true }) amountCents: number;
  @Prop({ default: 1 }) creditCost: number;
  @Prop({ default: '' }) message: string;
  @Prop({ default: '' }) meetupNote: string;
  // Kept so notifications can name the item without asking the Listing service again.
  @Prop({ default: '' }) listingTitle: string;
  @Prop({ default: 'pending', enum: ['pending', 'accepted', 'rejected', 'withdrawn', 'completed'] }) status: string;
}

export const OfferSchema = SchemaFactory.createForClass(Offer);
