import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type DealDocument = HydratedDocument<Deal>;
export type ReviewDocument = HydratedDocument<Review>;

@Schema({ timestamps: { createdAt: true, updatedAt: false } })
export class Deal {
  @Prop({ required: true, unique: true }) offerId: string;
  @Prop({ required: true }) listingId: string;
  @Prop({ required: true, index: true }) buyerId: string;
  @Prop({ required: true, index: true }) sellerId: string;
  @Prop({ required: true }) amountCents: number;
  @Prop({ default: '' }) listingTitle: string;
  @Prop({ default: 'accepted', enum: ['accepted', 'completed'] }) status: string;
  @Prop({ default: false }) buyerConfirmed: boolean;
  @Prop({ default: false }) sellerConfirmed: boolean;
  @Prop({ default: false }) buyerRated: boolean;
  @Prop({ default: false }) sellerRated: boolean;
  @Prop({ type: Date, default: null }) completedAt: Date | null;
}
export const DealSchema = SchemaFactory.createForClass(Deal);

@Schema({ timestamps: { createdAt: true, updatedAt: false } })
export class Review {
  @Prop({ required: true, index: true }) dealId: string;
  @Prop({ required: true }) reviewerId: string;
  @Prop({ required: true, index: true }) revieweeId: string;
  @Prop({ required: true, min: 1, max: 5 }) rating: number;
  @Prop({ required: true }) comment: string;
  @Prop({ default: '' }) listingTitle: string;
}
export const ReviewSchema = SchemaFactory.createForClass(Review);
