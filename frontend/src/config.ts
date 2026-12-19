// Per-service switch between mock data and the real backend.
// Next.js only fills in NEXT_PUBLIC_ variables when they are written out in full like this.

export type ServiceName =
  | "account"
  | "listings"
  | "offers"
  | "balance"
  | "deal"
  | "notifications"
  | "admin"
  | "chatting";

// Anything except the word "false" means "use mock data".
const isMock = (value: string | undefined): boolean => value !== "false";

export const MOCKS = {
  account: isMock(process.env.NEXT_PUBLIC_MOCK_ACCOUNT),
  listings: isMock(process.env.NEXT_PUBLIC_MOCK_LISTINGS),
  offers: isMock(process.env.NEXT_PUBLIC_MOCK_OFFERS),
  balance: isMock(process.env.NEXT_PUBLIC_MOCK_BALANCE),
  deal: isMock(process.env.NEXT_PUBLIC_MOCK_DEAL),
  notifications: isMock(process.env.NEXT_PUBLIC_MOCK_NOTIFICATIONS),
  admin: isMock(process.env.NEXT_PUBLIC_MOCK_ADMIN),
};

export const URLS: Record<ServiceName, string | undefined> = {
  account: process.env.NEXT_PUBLIC_ACCOUNT_URL,
  listings: process.env.NEXT_PUBLIC_LISTINGS_URL,
  offers: process.env.NEXT_PUBLIC_OFFERS_URL,
  balance: process.env.NEXT_PUBLIC_BALANCE_URL,
  deal: process.env.NEXT_PUBLIC_DEAL_URL,
  notifications: process.env.NEXT_PUBLIC_NOTIFICATIONS_URL,
  admin: process.env.NEXT_PUBLIC_ADMIN_URL,
  chatting: process.env.NEXT_PUBLIC_CHATTING_URL,
};
