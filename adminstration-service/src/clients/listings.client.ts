import { Listing } from './listing.types';

// What the Administration service needs from the Listing service.
// There is a fake version and a real version. ClientsModule picks one from .env.
export abstract class ListingsClient {
  // Gives the listing, or null when the Listing service has no such listing.
  abstract getListing(id: string, token: string): Promise<Listing | null>;

  // Gives every listing, including removed and sold ones.
  abstract getAllListings(token: string): Promise<Listing[]>;

  // Changes the status of a listing (for example removed, or active again).
  // Gives the updated listing, or null when there is no such listing.
  abstract setStatus(id: string, status: string, token: string): Promise<Listing | null>;
}
