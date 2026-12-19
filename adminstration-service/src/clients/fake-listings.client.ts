import { Injectable } from '@nestjs/common';
import { ListingsClient } from './listings.client';
import { Listing } from './listing.types';
import { makeFakeListings } from './fake-listings.data';

// Fake Listing service. It keeps six listings in memory. Used while FAKE_LISTINGS=true.
// The data is lost when the service restarts.
@Injectable()
export class FakeListingsClient extends ListingsClient {
  private listings: Listing[] = makeFakeListings();

  async getListing(id: string, token: string): Promise<Listing | null> {
    for (const listing of this.listings) {
      if (listing.id === id) {
        return listing;
      }
    }
    return null;
  }

  async getAllListings(token: string): Promise<Listing[]> {
    return this.listings;
  }

  async setStatus(id: string, status: string, token: string): Promise<Listing | null> {
    const listing = await this.getListing(id, token);
    if (!listing) {
      return null;
    }
    listing.status = status;
    return listing;
  }
}
