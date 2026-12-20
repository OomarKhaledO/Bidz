import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type UserDocument = HydratedDocument<User>;

@Schema({ timestamps: true })
export class User {
  @Prop({ required: true }) name: string;
  @Prop({ required: true }) handle: string;
  @Prop({ required: true, unique: true, lowercase: true }) email: string;
  @Prop({ required: true }) passwordHash: string;
  @Prop({ required: true }) location: string;
  @Prop({ default: '' }) bio: string;
  @Prop({ required: true }) joined: string;
  @Prop({ default: 0 }) rating: number;
  @Prop({ default: 0 }) reviewCount: number;
  @Prop({ default: false }) verified: boolean;
  @Prop({ default: 'active', enum: ['active', 'suspended'] }) status: string;
  @Prop({ default: 'member', enum: ['member', 'admin'] }) role: string;
}

export const UserSchema = SchemaFactory.createForClass(User);
