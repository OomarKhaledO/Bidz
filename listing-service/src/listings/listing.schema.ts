import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';
import { CATEGORIES, CONDITIONS, STATUSES } from './listing.constants';

export type ListingDocument = HydratedDocument<Listing>;

@Schema()
export class Question {
  @Prop({ required: true }) author: string;
  @Prop({ required: true }) question: string;
  @Prop({ default: '' }) answer: string;
}
export const QuestionSchema = SchemaFactory.createForClass(Question);

@Schema({ timestamps: true })
export class Listing {
  @Prop({ required: true }) title: string;
  @Prop({ required: true, enum: CATEGORIES }) category: string;
  @Prop({ required: true, enum: CONDITIONS }) condition: string;
  @Prop({ required: true }) priceCents: number;
  @Prop({ default: 'USD' }) currency: string;
  @Prop({ required: true }) location: string;
  @Prop({ required: true, index: true }) sellerId: string;
  @Prop({ default: false }) featured: boolean;
  @Prop({ default: 0 }) offerCount: number;
  @Prop({ type: [String], default: [] }) images: string[];
  @Prop({ default: '' }) summary: string;
  @Prop({ type: Object, default: {} }) specs: Record<string, string>;
  @Prop({ type: [QuestionSchema], default: [] }) qa: Question[];
  @Prop({ default: 'active', enum: STATUSES }) status: string;
}

export const ListingSchema = SchemaFactory.createForClass(Listing);
