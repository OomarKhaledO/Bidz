// In-memory stand-in for every service's MongoDB.
// It lives in the browser, so refreshing the page resets it.

import type { AppNotification, Deal, LedgerEntry, Listing, Offer, Report, Review, User } from "@/types";

// ---- Small helpers ----

export function uid(prefix: string): string {
  return prefix + "_" + Math.random().toString(36).slice(2, 9);
}

export function delay(ms: number = 140): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// An ISO date that many hours in the past.
function ago(hours: number): string {
  return new Date(Date.now() - hours * 3600 * 1000).toISOString();
}

function photo(id: string): string {
  return "https://images.unsplash.com/" + id + "?auto=format&fit=crop&w=1200&q=80";
}

// ---- The fake database ----

type Database = {
  currentUserId: string | null;
  users: User[];
  balances: Record<string, number>;
  ledger: Record<string, LedgerEntry[]>;
  listings: Listing[];
  offers: Offer[];
  deals: Deal[];
  reviews: Review[];
  reports: Report[];
  notifications: AppNotification[];
};

export const db: Database = {
  currentUserId: "u_nadia",

  users: [
    { id: "u_nadia", name: "Nadia Haddad", handle: "@nadia.archive", email: "nadia@bidz.example", location: "Zamalek, Cairo", bio: "Collecting mid-century ceramics, mechanical cameras, and analog audio. Meetup preferred near Nile cafes.", joined: "2023", rating: 4.92, reviewCount: 24, verified: true, status: "active", role: "member" },
    { id: "u_tariq", name: "Tariq Mansour", handle: "@tariq_works", email: "tariq@bidz.example", location: "Maadi, Cairo", bio: "Industrial designer clearing studio prototypes, drafting lamps, and architectural monographs.", joined: "2022", rating: 4.85, reviewCount: 19, verified: true, status: "active", role: "member" },
    { id: "u_claire", name: "Claire Beaumont", handle: "@claireb", email: "claire@bidz.example", location: "Heliopolis, Cairo", bio: "Film photographer and bookbinder. All lenses tested on digital body before listing.", joined: "2024", rating: 5, reviewCount: 11, verified: true, status: "active", role: "member" },
    { id: "u_omar", name: "Omar Khaled", handle: "@omar.k", email: "omar@bidz.example", location: "Nasr City, Cairo", bio: "Workshop clear-outs and furniture restoration.", joined: "2025", rating: 4.7, reviewCount: 8, verified: true, status: "active", role: "member" },
    { id: "u_admin", name: "Bidz Admin", handle: "@bidz.admin", email: "admin@bidz.example", location: "Cairo", bio: "Runs the Administration service.", joined: "2022", rating: 5, reviewCount: 0, verified: true, status: "active", role: "admin" },
  ],

  balances: { u_nadia: 18, u_tariq: 12, u_claire: 9, u_omar: 5, u_admin: 0 },

  ledger: {
    u_nadia: [
      { id: "c_2", type: "spend", delta: -1, label: "Offer stake · Leica M3", createdAt: ago(2) },
      { id: "c_3", type: "earn", delta: 2, label: "Completed deal bonus · Field Watch", createdAt: ago(12 * 24) },
      { id: "c_4", type: "refund", delta: 1, label: "Seller declined prior bid · Ceramic Bowl", createdAt: ago(18 * 24) },
      { id: "c_1", type: "grant", delta: 15, label: "Welcome member allocation", createdAt: ago(40 * 24) },
    ],
  },

  listings: [
    { id: "l_1", title: "Leica M3 Double-Stroke + 50mm Summicron Rigid", category: "Cameras & Optics", condition: "Very Good", price: 1450, currency: "USD", location: "Heliopolis, Cairo", sellerId: "u_claire", featured: true, offerCount: 4, images: [photo("photo-1516035069371-29a1b244cc32"), photo("photo-1502920917128-1aa500764cbd")], summary: "Serial #948xxx. Shutter speeds accurate across all curtains; rangefinder patch crisp and contrasty.", specs: { History: "Single owner since 2014, CLA'd in Zurich", Included: "Original metal lens cap, leather half-case", Meetup: "Public cafe or studio inspection" }, qa: [{ id: "q_1", author: "Nadia Haddad", question: "Any haze inside the rear element under penlight?", answer: "Clean glass, just two micro dust specks that don't affect contrast." }], status: "active", createdAt: ago(30 * 24) },
    { id: "l_2", title: "Braun Dieter Rams SK4 Phonosuper Replica Cabinet", category: "Audio & Hi-Fi", condition: "Good", price: 680, currency: "USD", location: "Maadi, Cairo", sellerId: "u_tariq", featured: true, offerCount: 2, images: [photo("photo-1545454675-3531b543be5d")], summary: "White lacquered steel chassis with smoked acrylic lid. Warm tube-style preamp stage restored last autumn.", specs: { History: "Estate find, recapped capacitors", Included: "Power cord, DIN-to-RCA adapter", Meetup: "Ground-floor pickup with dolly available" }, qa: [], status: "active", createdAt: ago(25 * 24) },
    { id: "l_3", title: "Wheel-Thrown Stoneware Tea Set (5 Pieces)", category: "Ceramics", condition: "New / Unused", price: 190, currency: "USD", location: "Zamalek, Cairo", sellerId: "u_nadia", featured: false, offerCount: 3, images: [photo("photo-1610701596007-11502861dcfa")], summary: "Ash-glazed stoneware teapot and four yunomi cups fired to cone 10 reduction. Food-safe interior.", specs: { History: "Fayoum & Zamalek collaborative kiln", Included: "Woven linen storage wrap", Meetup: "Zamalek riverside promenade" }, qa: [], status: "active", createdAt: ago(20 * 24) },
    { id: "l_4", title: "Architectural Monographs Lot: Tadao Ando & Barragán", category: "Books & Print", condition: "Like New", price: 240, currency: "USD", location: "Maadi, Cairo", sellerId: "u_tariq", featured: false, offerCount: 1, images: [photo("photo-1544716278-ca5e3f4abd8c")], summary: "Four clothbound hardcover volumes with slipcases intact. Zero annotations or spine creasing.", specs: { History: "Architecture studio library deaccession", Included: "All 4 volumes + archival dust jackets", Meetup: "Maadi Road 9 bookstore" }, qa: [], status: "active", createdAt: ago(15 * 24) },
    { id: "l_5", title: "Oak Drafting Stool & Cast-Iron Swivel Base", category: "Furniture & Objects", condition: "Fair", price: 155, currency: "USD", location: "Nasr City, Cairo", sellerId: "u_omar", featured: false, offerCount: 0, images: [photo("photo-1503602642458-232111445657")], summary: "Heavy patina on the seat ring; spindle adjusts smoothly from 58cm to 74cm.", specs: { History: "Workshop surplus", Included: "Stool only", Meetup: "Car trunk recommended" }, qa: [], status: "active", createdAt: ago(5 * 24) },
    { id: "l_6", title: "Vintage Manual Chronograph Field Watch (37mm)", category: "Watches & Tools", condition: "Very Good", price: 520, currency: "USD", location: "Heliopolis, Cairo", sellerId: "u_claire", featured: false, offerCount: 5, images: [photo("photo-1524592094714-0f0654e20314")], summary: "Crisp cream dial, blued steel hands, and tan bridle leather strap. Keeps +8s/day.", specs: { History: "Serviced 14 months ago, pressure test slip", Included: "Original strap + spring bar tool", Meetup: "Watchmaker shop verification welcome" }, qa: [], status: "active", createdAt: ago(10 * 24) },
  ],

  offers: [
    { id: "o_1", listingId: "l_1", buyerId: "u_nadia", sellerId: "u_claire", amount: 1320, creditCost: 1, message: "Can meet Tuesday afternoon with cash inspection. Happy to cover lunch at Korba.", meetupNote: "Korba Square, Heliopolis", status: "accepted", createdAt: ago(2) },
    { id: "o_2", listingId: "l_2", buyerId: "u_nadia", sellerId: "u_tariq", amount: 610, creditCost: 1, message: "Would love to audition the preamp stage before finalizing.", meetupNote: "Maadi Studio", status: "pending", createdAt: ago(5) },
    { id: "o_3", listingId: "l_3", buyerId: "u_tariq", sellerId: "u_nadia", amount: 175, creditCost: 1, message: "Picking up for a client dinner table this weekend.", meetupNote: "Zamalek", status: "pending", createdAt: ago(24) },
    { id: "o_5", listingId: "l_4", buyerId: "u_nadia", sellerId: "u_tariq", amount: 225, creditCost: 1, message: "Pickup done, thanks for the dust jackets.", meetupNote: "Maadi Road 9", status: "completed", createdAt: ago(6 * 24) },
    { id: "o_4", listingId: "l_6", buyerId: "u_nadia", sellerId: "u_claire", amount: 480, creditCost: 1, message: "Deal completed last month, leaving this record for reference.", meetupNote: "Heliopolis", status: "completed", createdAt: ago(12 * 24) },
  ],

  // Created by the Deal service when an offer is accepted.
  deals: [
    { id: "d_1", offerId: "o_1", listingId: "l_1", buyerId: "u_nadia", sellerId: "u_claire", amount: 1320, status: "accepted", buyerConfirmed: true, sellerConfirmed: false, buyerRated: false, sellerRated: false, createdAt: ago(1.5) },
    { id: "d_5", offerId: "o_5", listingId: "l_4", buyerId: "u_nadia", sellerId: "u_tariq", amount: 225, status: "completed", buyerConfirmed: true, sellerConfirmed: true, buyerRated: false, sellerRated: true, createdAt: ago(6 * 24), completedAt: ago(5 * 24) },
    { id: "d_4", offerId: "o_4", listingId: "l_6", buyerId: "u_nadia", sellerId: "u_claire", amount: 480, status: "completed", buyerConfirmed: true, sellerConfirmed: true, buyerRated: true, sellerRated: true, createdAt: ago(12 * 24), completedAt: ago(11 * 24) },
  ],

  reviews: [
    { id: "r_1", dealId: "d_4", reviewerId: "u_claire", revieweeId: "u_nadia", rating: 5, comment: "Punctual, clear communication, and fair negotiation.", listingTitle: "Vintage Manual Chronograph Field Watch", createdAt: ago(11 * 24) },
    { id: "r_3", dealId: "d_5", reviewerId: "u_tariq", revieweeId: "u_nadia", rating: 5, comment: "Easy handoff, exact amount, on time.", listingTitle: "Architectural Monographs Lot", createdAt: ago(5 * 24) },
    { id: "r_2", dealId: "d_4", reviewerId: "u_nadia", revieweeId: "u_claire", rating: 5, comment: "Item matched every detail of the history notes.", listingTitle: "Vintage Manual Chronograph Field Watch", createdAt: ago(11 * 24) },
  ],

  // Kept by the Administration service. Members send these from a listing page.
  reports: [
    { id: "rp_1", listingId: "l_5", reporterId: "u_nadia", reason: "Photo does not look like the real item.", status: "open", createdAt: ago(8) },
  ],

  notifications: [
    { id: "n_1", userId: "u_nadia", title: "Offer accepted on Leica M3", detail: "Claire Beaumont accepted $1,320. Your conversation is open.", createdAt: ago(1), read: false, link: "/chatting?offerId=o_1&listingId=l_1" },
    { id: "n_2", userId: "u_nadia", title: "New offer on Stoneware Tea Set", detail: "Tariq Mansour offered $175.", createdAt: ago(24), read: false, link: "/offers?tab=received" },
    { id: "n_3", userId: "u_nadia", title: "Offers use 1 credit", detail: "1 credit is staked per offer and refunded if it is declined or withdrawn.", createdAt: ago(72), read: true, link: "/balance" },
  ],
};

// ---- Helper functions the mock services share ----

// The id of the signed-in user, or an empty text when nobody is signed in.
export function me(): string {
  if (db.currentUserId === null) {
    return "";
  }
  return db.currentUserId;
}

export function userOf(id: string): User | undefined {
  return db.users.find((user) => user.id === id);
}

export function listingOf(id: string): Listing | undefined {
  return db.listings.find((listing) => listing.id === id);
}

export function notify(userId: string, title: string, detail: string, link: string): void {
  const note: AppNotification = {
    id: uid("n"),
    userId: userId,
    title: title,
    detail: detail,
    link: link,
    read: false,
    createdAt: new Date().toISOString(),
  };
  db.notifications.unshift(note);
}

// Changes the balance and writes one line in the history.
export function addLedger(userId: string, type: LedgerEntry["type"], delta: number, label: string): void {
  const oldBalance = db.balances[userId] || 0;
  db.balances[userId] = oldBalance + delta;

  if (!db.ledger[userId]) {
    db.ledger[userId] = [];
  }

  const entry: LedgerEntry = {
    id: uid("c"),
    type: type,
    delta: delta,
    label: label,
    createdAt: new Date().toISOString(),
  };
  db.ledger[userId].unshift(entry);
}
