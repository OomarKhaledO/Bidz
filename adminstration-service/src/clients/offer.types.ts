// An offer in the format from CONTRACT.md (section 5).
export type Offer = {
  id: string;
  listingId: string;
  buyerId: string;
  sellerId: string;
  amountCents: number;
  creditCost: number;
  message: string;
  meetupNote: string;
  status: string;
  createdAt: string;
};
