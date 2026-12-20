// Data shapes used across the whole frontend.
// Each type matches what one service sends us (see CONTRACT.md).

export type Condition = "New / Unused" | "Like New" | "Very Good" | "Good" | "Fair";

export type UserStatus = "active" | "suspended";
export type UserRole = "member" | "admin";

export type User = {
  id: string;
  name: string;
  handle: string;
  email: string;
  location: string;
  bio: string;
  joined: string;
  rating: number;
  reviewCount: number;
  verified: boolean;
  status: UserStatus;
  role: UserRole;
};

export type Question = {
  id: string;
  author: string;
  question: string;
  answer: string | null;
};

export type ListingSpecs = {
  History: string;
  Included: string;
  Meetup: string;
};

export type ListingStatus = "active" | "sold" | "removed";

export type Listing = {
  id: string;
  title: string;
  category: string;
  condition: Condition;
  price: number;
  currency: string;
  location: string;
  sellerId: string;
  featured: boolean;
  offerCount: number;
  images: string[];
  summary: string;
  specs: ListingSpecs;
  qa: Question[];
  status: ListingStatus;
  createdAt: string;
};

export type ListingFilters = {
  q?: string;
  category?: string;
  condition?: string;
  location?: string;
  maxPrice?: number;
  sort?: string;
};

export type ListingList = {
  items: Listing[];
  total: number;
};

// What the Create Listing form sends.
export type NewListing = {
  title: string;
  category: string;
  condition: Condition;
  price: number;
  location: string;
  summary: string;
  history: string;
  images: string[];
};

// What the edit form can change.
export type ListingChanges = {
  title?: string;
  price?: number;
  summary?: string;
  condition?: Condition;
  category?: string;
  location?: string;
  status?: ListingStatus;
};

export type OfferStatus = "pending" | "accepted" | "rejected" | "withdrawn" | "completed";

export type Offer = {
  id: string;
  listingId: string;
  buyerId: string;
  sellerId: string;
  amount: number;
  creditCost: number;
  message: string;
  meetupNote: string;
  status: OfferStatus;
  createdAt: string;
};

export type NewOffer = {
  listingId: string;
  amount: number;
  message: string;
  meetupNote: string;
};

export type DealStatus = "accepted" | "completed";

export type Deal = {
  id: string;
  offerId: string;
  listingId: string;
  buyerId: string;
  sellerId: string;
  amount: number;
  status: DealStatus;
  buyerConfirmed: boolean;
  sellerConfirmed: boolean;
  buyerRated: boolean;
  sellerRated: boolean;
  createdAt: string;
  completedAt?: string;
};

export type Review = {
  id: string;
  dealId: string;
  reviewerId: string;
  revieweeId: string;
  rating: number;
  comment: string;
  listingTitle: string;
  createdAt: string;
};

export type NewReview = {
  dealId: string;
  rating: number;
  comment: string;
};

export type LedgerType = "grant" | "spend" | "refund" | "earn";

export type LedgerEntry = {
  id: string;
  type: LedgerType;
  delta: number;
  label: string;
  createdAt: string;
};

export type AppNotification = {
  id: string;
  userId: string;
  title: string;
  detail: string;
  createdAt: string;
  read: boolean;
  link: string;
};

export type ReportStatus = "open" | "dismissed" | "actioned";

export type Report = {
  id: string;
  listingId: string;
  reporterId: string;
  reason: string;
  status: ReportStatus;
  createdAt: string;
};

export type AdminStats = {
  users: number;
  suspendedUsers: number;
  activeListings: number;
  soldListings: number;
  removedListings: number;
  offers: number;
  pendingOffers: number;
  deals: number;
  completedDeals: number;
  openReports: number;
};

export type LoginInput = { email: string; password: string };
export type RegisterInput = { name: string; email: string; password: string; location: string };

// The public totals from GET /public/stats (no names, no emails).
export type PublicStats = {
  members: number;
  activeListings: number;
  completedDeals: number;
  updatedAt: string;
};

// One request that reached the Administration service (from the live traffic stream).
export type TrafficEvent = {
  id: number;
  time: string;
  method: string;
  path: string;
  status: number;
  milliseconds: number;
  user: string | null;
  // Set by the API gateway: which service answered, and why this request is critical.
  service?: string;
  reason?: string;
};
