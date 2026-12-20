import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type ConversationDocument = HydratedDocument<Conversation>;
export type MessageDocument = HydratedDocument<Message>;

// One conversation per accepted offer (so one per listing and buyer).
@Schema({ timestamps: { createdAt: true, updatedAt: false } })
export class Conversation {
  @Prop({ required: true, unique: true }) offerId: string;
  @Prop({ required: true }) listingId: string;
  @Prop({ required: true, index: true }) buyerId: string;
  @Prop({ required: true, index: true }) sellerId: string;
  @Prop({ type: Date, default: () => new Date() }) updatedAt: Date;
  @Prop({ default: '' }) lastMessage: string;
}
export const ConversationSchema = SchemaFactory.createForClass(Conversation);

@Schema({ timestamps: { createdAt: true, updatedAt: false } })
export class Message {
  @Prop({ required: true, index: true }) conversationId: string;
  @Prop({ required: true }) senderId: string;
  @Prop({ required: true }) text: string;
}
export const MessageSchema = SchemaFactory.createForClass(Message);
