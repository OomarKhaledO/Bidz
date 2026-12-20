import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';

export const CATEGORIES = [
  'Cameras & Optics',
  'Furniture & Objects',
  'Audio & Hi-Fi',
  'Books & Print',
  'Ceramics',
  'Watches & Tools',
] as const;
export const CONDITIONS = [
  'New / Unused',
  'Like New',
  'Very Good',
  'Good',
  'Fair',
] as const;
export const STATUSES = ['active', 'sold', 'removed'] as const;

@Schema({ _id: false })
export class ListingSpecs {
  @Prop()
  History: string;

  @Prop()
  Included: string;

  @Prop()
  Meetup: string;
}

@Schema()
export class ListingQuestion {
  _id: Types.ObjectId;

  @Prop({ required: true })
  author: string;

  @Prop({ required: true })
  question: string;

  @Prop({ type: String, default: null })
  answer: string | null;
}

@Schema({ timestamps: true, versionKey: false })
export class Listing {
  @Prop({ required: true })
  title: string;

  @Prop({ type: String, enum: CATEGORIES, required: true })
  category: (typeof CATEGORIES)[number];

  @Prop({ type: String, enum: CONDITIONS, required: true })
  condition: (typeof CONDITIONS)[number];

  // Whole cents, because decimals such as 19.99 don't store exactly.
  @Prop({ required: true })
  priceCents: number;

  @Prop({ default: 'USD' })
  currency: string;

  @Prop({ required: true })
  location: string;

  // The user id from account-service. Services don't share a database.
  @Prop({ required: true, index: true })
  sellerId: string;

  @Prop({ default: false })
  featured: boolean;

  @Prop({ default: 0 })
  offerCount: number;

  @Prop({ type: [String], default: [] })
  images: string[];

  @Prop({ default: '' })
  summary: string;

  @Prop({ type: SchemaFactory.createForClass(ListingSpecs), required: true })
  specs: ListingSpecs;

  @Prop({
    type: [SchemaFactory.createForClass(ListingQuestion)],
    default: [],
  })
  qa: ListingQuestion[];

  @Prop({ type: String, enum: STATUSES, default: 'active', index: true })
  status: (typeof STATUSES)[number];

  createdAt: Date;
}

export type ListingDocument = HydratedDocument<Listing>;
export const ListingSchema = SchemaFactory.createForClass(Listing);

/** The Listing format from CONTRACT.md. */
export function toListing(listing: ListingDocument) {
  const { History, Included, Meetup } = listing.specs;
  return {
    id: listing.id as string,
    title: listing.title,
    category: listing.category,
    condition: listing.condition,
    priceCents: listing.priceCents,
    currency: listing.currency,
    location: listing.location,
    sellerId: listing.sellerId,
    featured: listing.featured,
    offerCount: listing.offerCount,
    images: listing.images,
    summary: listing.summary,
    specs: { History, Included, Meetup },
    qa: listing.qa.map(({ _id, author, question, answer }) => ({
      id: _id.toString(),
      author,
      question,
      answer,
    })),
    status: listing.status,
    createdAt: listing.createdAt,
  };
}
