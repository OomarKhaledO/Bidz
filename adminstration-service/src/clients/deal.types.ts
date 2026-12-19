// A deal in the format from CONTRACT.md (section 7).
export type Deal = {
  id: string;
  offerId: string;
  listingId: string;
  buyerId: string;
  sellerId: string;
  amountCents: number;
  status: string;
  buyerConfirmed: boolean;
  sellerConfirmed: boolean;
  buyerRated: boolean;
  sellerRated: boolean;
  createdAt: string;
  completedAt: string | null;
};
