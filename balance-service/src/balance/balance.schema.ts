import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

// One document per member: the current number of credits.
@Schema()
export class Wallet {
  @Prop({ required: true, unique: true }) userId: string;
  @Prop({ default: 0, min: 0 }) credits: number;
}
export type WalletDocument = HydratedDocument<Wallet>;
export const WalletSchema = SchemaFactory.createForClass(Wallet);

// One document per change: the history the member sees.
@Schema({ timestamps: { createdAt: true, updatedAt: false } })
export class LedgerEntry {
  @Prop({ required: true, index: true }) userId: string;
  @Prop({ required: true, enum: ['grant', 'spend', 'refund', 'earn'] }) type: string;
  @Prop({ required: true }) delta: number;
  @Prop({ required: true }) label: string;
}
export type LedgerEntryDocument = HydratedDocument<LedgerEntry>;
export const LedgerEntrySchema = SchemaFactory.createForClass(LedgerEntry);
