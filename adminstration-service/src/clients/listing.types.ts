// A listing in the format from CONTRACT.md (section 4).
export type Listing = {
  id: string;
  title: string;
  category: string;
  condition: string;
  priceCents: number;
  currency: string;
  location: string;
  sellerId: string;
  featured: boolean;
  offerCount: number;
  images: string[];
  summary: string;
  specs: Record<string, string>;
  qa: { id: string; author: string; question: string; answer: string }[];
  status: string;
  createdAt: string;
};
