import { Offer } from './offer.types';

// What the Administration service needs from the Offers service.
export abstract class OffersClient {
  // Gives every offer of every member and every status.
  abstract getAllOffers(token: string): Promise<Offer[]>;
}
