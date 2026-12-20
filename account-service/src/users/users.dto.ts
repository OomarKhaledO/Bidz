import { z } from 'zod';
import { USER_STATUSES } from './user.schema';

const email = z
  .string('Enter your email.')
  .trim()
  .toLowerCase()
  .pipe(z.email('Enter a valid email.'));

export const registerSchema = z.object({
  name: z
    .string('Enter your name.')
    .trim()
    .min(1, 'Enter your name.')
    .max(80, 'Use a name of at most 80 characters.'),
  email,
  password: z
    .string('Enter a password.')
    .min(8, 'Use a password of at least 8 characters.')
    .max(128, 'Use a password of at most 128 characters.'),
  location: z
    .string('Enter your area.')
    .trim()
    .min(1, 'Enter your area.')
    .max(100, 'Use an area of at most 100 characters.'),
});
export type RegisterDto = z.infer<typeof registerSchema>;

export const loginSchema = z.object({
  email,
  password: z.string('Enter your password.'),
});
export type LoginDto = z.infer<typeof loginSchema>;

export const updateMeSchema = z.strictObject({
  bio: z
    .string('Enter a bio.')
    .trim()
    .max(500, 'Use a bio of at most 500 characters.'),
});
export type UpdateMeDto = z.infer<typeof updateMeSchema>;

// "id1,id2,id3" becomes a list. Text that can't be an id is left out.
export const idsSchema = z
  .string('Add the ids to look up, like ?ids=id1,id2.')
  .transform((text) => text.split(',').filter(isId))
  .refine((ids) => ids.length <= 200, 'Ask for at most 200 members at a time.');

export const statusSchema = z.object({
  status: z.enum(USER_STATUSES, 'Status must be active or suspended.'),
});
export type StatusDto = z.infer<typeof statusSchema>;

export const ratingSchema = z.object({
  rating: z
    .number('Rating must be a number from 0 to 5.')
    .min(0, 'Rating must be a number from 0 to 5.')
    .max(5, 'Rating must be a number from 0 to 5.'),
  reviewCount: z
    .int('Review count must be a whole number.')
    .min(0, 'Review count cannot be negative.'),
});
export type RatingDto = z.infer<typeof ratingSchema>;

export function isId(text: string): boolean {
  return /^[0-9a-f]{24}$/i.test(text);
}
