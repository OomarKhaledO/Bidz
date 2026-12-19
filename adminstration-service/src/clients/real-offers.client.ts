import { BadGatewayException } from '@nestjs/common';
import { OffersClient } from './offers.client';
import { Offer } from './offer.types';
import { callService, fixId, listFrom } from './service-call';

// The real Offers service. Used when FAKE_OFFERS=false.
//
// The Offers service must offer this call to a token with role = admin:
//   GET /offers/all   (every offer of every member, any status)
export class RealOffersClient extends OffersClient {
  constructor(private readonly baseUrl: string) {
    super();
  }

  async getAllOffers(token: string): Promise<Offer[]> {
    const result = await callService('Offers', this.baseUrl, '/offers/all', token);

    if (result.status >= 400) {
      throw new BadGatewayException('The Offers service could not give the offers.');
    }

    const offers: Offer[] = [];
    for (const item of listFrom(result.data)) {
      offers.push(fixId(item) as Offer);
    }
    return offers;
  }
}
