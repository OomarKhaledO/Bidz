import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type NotificationDocument = HydratedDocument<Notification>;

@Schema({ timestamps: { createdAt: true, updatedAt: false } })
export class Notification {
  @Prop({ required: true, index: true }) userId: string;
  @Prop({ required: true }) title: string;
  @Prop({ default: '' }) detail: string;
  @Prop({ default: false }) read: boolean;
  // A path inside the frontend, like /deals or /offers?tab=received.
  @Prop({ default: '/' }) link: string;
}

export const NotificationSchema = SchemaFactory.createForClass(Notification);
