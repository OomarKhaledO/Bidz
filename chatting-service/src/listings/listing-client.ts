import {
  Injectable,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';

export interface Listing {
  id: string;
  sellerId: string;
  status: 'active' | 'sold';
}

// Listings belong to listing-service, so they are read through its API.
@Injectable()
export class ListingClient {
  async findOne(id: string): Promise<Listing> {
    const baseUrl = process.env.LISTING_SERVICE_URL ?? 'http://localhost:3002';
    let response: Response;
    try {
      response = await fetch(`${baseUrl}/listings/${id}`, {
        signal: AbortSignal.timeout(5000),
      });
    } catch {
      throw new ServiceUnavailableException('Listing service is unavailable');
    }
    if (response.status === 404) {
      throw new NotFoundException('Listing not found');
    }
    if (!response.ok) {
      throw new ServiceUnavailableException('Listing service is unavailable');
    }
    return (await response.json()) as Listing;
  }
}
