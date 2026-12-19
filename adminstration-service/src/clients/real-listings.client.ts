import { BadGatewayException } from '@nestjs/common';
import { ListingsClient } from './listings.client';
import { Listing } from './listing.types';
import { callService, fixId } from './service-call';

// The real Listing service. Used when FAKE_LISTINGS=false.
//
// The Listing service must offer these calls to a token with role = admin:
//   GET   /listings/:id          (also for a removed listing)
//   GET   /listings/all          (every listing, any status)
//   PATCH /listings/:id          { status }  (an admin may change the status of any listing)
export class RealListingsClient extends ListingsClient {
  constructor(private readonly baseUrl: string) {
    super();
  }

  async getListing(id: string, token: string): Promise<Listing | null> {
    const result = await callService('Listing', this.baseUrl, '/listings/' + id, token);

    if (result.status === 404) {
      return null;
    }
    if (result.status >= 400) {
      throw new BadGatewayException('The Listing service could not give the listing.');
    }

    return fixId(result.data) as Listing;
  }

  async getAllListings(token: string): Promise<Listing[]> {
    const result = await callService('Listing', this.baseUrl, '/listings/all', token);

    if (result.status >= 400) {
      throw new BadGatewayException('The Listing service could not give the listings.');
    }

    // The list is either a plain array or { items: [...] }.
    let items: any[] = [];
    if (Array.isArray(result.data)) {
      items = result.data;
    } else if (result.data && Array.isArray(result.data.items)) {
      items = result.data.items;
    }

    const listings: Listing[] = [];
    for (const item of items) {
      listings.push(fixId(item) as Listing);
    }
    return listings;
  }

  async setStatus(id: string, status: string, token: string): Promise<Listing | null> {
    const result = await callService(
      'Listing',
      this.baseUrl,
      '/listings/' + id,
      token,
      'PATCH',
      { status: status },
    );

    if (result.status === 404) {
      return null;
    }
    if (result.status >= 400) {
      throw new BadGatewayException('The Listing service could not change the listing.');
    }

    return fixId(result.data) as Listing;
  }
}
