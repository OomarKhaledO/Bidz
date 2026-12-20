import { z } from 'zod';
import { CATEGORIES, CONDITIONS, STATUSES } from './listing.schema';

const editableFields = {
  title: z
    .string('Add a title.')
    .trim()
    .min(1, 'Add a title.')
    .max(120, 'Use a title of at most 120 characters.'),
  category: z.enum(CATEGORIES, 'Choose a category from the list.'),
  condition: z.enum(CONDITIONS, 'Choose a condition from the list.'),
  priceCents: z
    .int('Enter a price in whole cents.')
    .positive('Enter an asking price above 0.'),
  location: z
    .string('Add a meetup area.')
    .trim()
    .min(1, 'Add a meetup area.')
    .max(100, 'Use a meetup area of at most 100 characters.'),
  summary: z
    .string('Add a description.')
    .trim()
    .max(5000, 'Use a description of at most 5000 characters.'),
};

export const createListingSchema = z.strictObject({
  ...editableFields,
  history: z
    .string('The history must be text.')
    .trim()
    .max(1000, 'Use a history of at most 1000 characters.')
    .default(''),
  images: z
    .array(
      z.url({
        protocol: /^https?$/,
        error: 'Each photo must be a web address.',
      }),
      'Photos must be a list of web addresses.',
    )
    .max(10, 'Add at most 10 photos.')
    .default([]),
});
export type CreateListingDto = z.infer<typeof createListingSchema>;

export const updateListingSchema = z
  .strictObject({
    ...editableFields,
    status: z.enum(STATUSES, 'Status must be active, sold or removed.'),
  })
  .partial();
export type UpdateListingDto = z.infer<typeof updateListingSchema>;

export const browseSchema = z.object({
  q: z.string().trim().optional(),
  category: z.string().optional(),
  condition: z.string().optional(),
  location: z.string().trim().optional(),
  maxPriceCents: z.coerce
    .number('The highest price must be a number.')
    .optional(),
  sort: z
    .enum(
      ['featured', 'price-asc', 'price-desc', 'offers'],
      'Sort by featured, price-asc, price-desc or offers.',
    )
    .default('featured'),
});
export type BrowseQuery = z.infer<typeof browseSchema>;

export const questionSchema = z.object({
  question: z
    .string('Write a question.')
    .trim()
    .min(1, 'Write a question.')
    .max(500, 'Use a question of at most 500 characters.'),
});
export type QuestionDto = z.infer<typeof questionSchema>;

export const answerSchema = z.object({
  answer: z
    .string('Write an answer.')
    .trim()
    .min(1, 'Write an answer.')
    .max(1000, 'Use an answer of at most 1000 characters.'),
});
export type AnswerDto = z.infer<typeof answerSchema>;
