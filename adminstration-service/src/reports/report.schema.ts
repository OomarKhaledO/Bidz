import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type ReportStatus = 'open' | 'dismissed' | 'actioned';

// A report that a member sent about a listing. This service owns this data.
@Schema({ timestamps: { createdAt: true, updatedAt: false }, versionKey: false })
export class Report {
  @Prop({ required: true })
  listingId: string;

  @Prop({ required: true })
  reporterId: string;

  @Prop({ required: true })
  reason: string;

  @Prop({ required: true, enum: ['open', 'dismissed', 'actioned'], default: 'open' })
  status: string;
}

export type ReportDocument = HydratedDocument<Report>;
export const ReportSchema = SchemaFactory.createForClass(Report);
