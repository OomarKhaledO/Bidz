import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export const USER_STATUSES = ['active', 'suspended'] as const;
export type UserStatus = (typeof USER_STATUSES)[number];
export type UserRole = 'member' | 'admin';

@Schema({ timestamps: true, versionKey: false })
export class User {
  @Prop({ required: true })
  name: string;

  @Prop({ required: true, unique: true })
  email: string;

  // Never loaded unless a query asks for it.
  @Prop({ required: true, select: false })
  passwordHash: string;

  @Prop({ required: true })
  location: string;

  @Prop({ default: 'New Bidz member exploring person-to-person finds.' })
  bio: string;

  @Prop({ default: 5 })
  rating: number;

  @Prop({ default: 0 })
  reviewCount: number;

  @Prop({ default: true })
  verified: boolean;

  @Prop({ type: String, enum: USER_STATUSES, default: 'active' })
  status: UserStatus;

  @Prop({ type: String, enum: ['member', 'admin'], default: 'member' })
  role: UserRole;

  createdAt: Date;
}

export type UserDocument = HydratedDocument<User>;
export const UserSchema = SchemaFactory.createForClass(User);

/** What other members may see: the User format from CONTRACT.md without the email. */
export function toPublicUser(user: UserDocument) {
  return {
    id: user.id as string,
    name: user.name,
    handle: '@' + user.name.toLowerCase().split(/\s+/).join('_'),
    location: user.location,
    bio: user.bio,
    joined: String(user.createdAt.getUTCFullYear()),
    rating: user.rating,
    reviewCount: user.reviewCount,
    verified: user.verified,
    status: user.status,
    role: user.role,
  };
}

/** The full User format, for the member themself and for admins. */
export function toUser(user: UserDocument) {
  return { ...toPublicUser(user), email: user.email };
}
