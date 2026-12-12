import { z } from 'zod';

export const placeOfferSchema = z.strictObject({
  listingId: z.uuid(),
  amountCents: z.number().int().positive(),
});
export type PlaceOfferDto = z.infer<typeof placeOfferSchema>;

export const pageSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});
export type PageQuery = z.infer<typeof pageSchema>;

export const receivedOffersSchema = pageSchema.extend({
  listingId: z.uuid().optional(),
});
export type ReceivedOffersQuery = z.infer<typeof receivedOffersSchema>;
