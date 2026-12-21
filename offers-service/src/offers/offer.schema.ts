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

// The database itself keeps two rules, so two requests at the same moment can't break them:
// one pending offer per buyer per listing (rule 4), and one accepted offer per listing (rule 8).
OfferSchema.index({ listingId: 1, buyerId: 1 }, { name: 'one_pending_offer_per_buyer', unique: true, partialFilterExpression: { status: 'pending' } });
OfferSchema.index({ listingId: 1 }, { name: 'one_accepted_offer_per_listing', unique: true, partialFilterExpression: { status: 'accepted' } });
