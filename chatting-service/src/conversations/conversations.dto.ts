import { z } from 'zod';

export const startConversationSchema = z.strictObject({ listingId: z.uuid() });
export type StartConversationDto = z.infer<typeof startConversationSchema>;

export const sendMessageSchema = z.strictObject({
  text: z.string().trim().min(1).max(2000),
});
export type SendMessageDto = z.infer<typeof sendMessageSchema>;

export const pageSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});
export type PageQuery = z.infer<typeof pageSchema>;
