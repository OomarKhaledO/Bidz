import { Injectable } from '@nestjs/common';
import { DealsClient } from './deals.client';
import { Deal } from './deal.types';

// Date helper: a date some days ago, as an ISO text.
function daysAgo(days: number): string {
  const time = Date.now() - days * 24 * 60 * 60 * 1000;
  return new Date(time).toISOString();
}

// Fake Deal service. The same three deals the frontend mock uses. Used while FAKE_DEALS=true.
@Injectable()
export class FakeDealsClient extends DealsClient {
  private deals: Deal[] = [
    {
      id: 'd_1',
      offerId: 'o_1',
      listingId: 'l_1',
      buyerId: 'u_nadia',
      sellerId: 'u_claire',
      amountCents: 132000,
      status: 'accepted',
      buyerConfirmed: true,
      sellerConfirmed: false,
      buyerRated: false,
      sellerRated: false,
      createdAt: daysAgo(1.5),
      completedAt: null,
    },
    {
      id: 'd_5',
      offerId: 'o_5',
      listingId: 'l_4',
      buyerId: 'u_nadia',
      sellerId: 'u_tariq',
      amountCents: 22500,
      status: 'completed',
      buyerConfirmed: true,
      sellerConfirmed: true,
      buyerRated: false,
      sellerRated: true,
      createdAt: daysAgo(6),
      completedAt: daysAgo(5),
    },
    {
      id: 'd_4',
      offerId: 'o_4',
      listingId: 'l_6',
      buyerId: 'u_nadia',
      sellerId: 'u_claire',
      amountCents: 48000,
      status: 'completed',
      buyerConfirmed: true,
      sellerConfirmed: true,
      buyerRated: true,
      sellerRated: true,
      createdAt: daysAgo(12),
      completedAt: daysAgo(11),
    },
  ];

  async getAllDeals(token: string): Promise<Deal[]> {
    return this.deals;
  }
}
