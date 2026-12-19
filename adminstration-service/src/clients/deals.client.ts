import { Deal } from './deal.types';

// What the Administration service needs from the Deal service.
export abstract class DealsClient {
  // Gives every deal of every member and every status.
  abstract getAllDeals(token: string): Promise<Deal[]>;
}
