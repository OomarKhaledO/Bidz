import { z } from 'zod';
import { LISTING_CONDITIONS, LISTING_STATUSES } from './listing.entity';

export const createListingSchema = z.strictObject({
  title: z.string().trim().min(3).max(100),
  description: z.string().trim().min(1).max(5000),
  priceCents: z.number().int().positive(),
  category: z.string().trim().min(1).max(50),
  condition: z.enum(LISTING_CONDITIONS),
});
export type CreateListingDto = z.infer<typeof createListingSchema>;

export const updateListingSchema = createListingSchema
  .extend({ status: z.enum(LISTING_STATUSES) })
  .partial();
export type UpdateListingDto = z.infer<typeof updateListingSchema>;

export const pageSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});
export type PageQuery = z.infer<typeof pageSchema>;
