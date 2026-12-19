import { Injectable } from '@nestjs/common';
import { OffersClient } from './offers.client';
import { Offer } from './offer.types';

// Date helper: a date some days ago, as an ISO text.
function daysAgo(days: number): string {
  const time = Date.now() - days * 24 * 60 * 60 * 1000;
  return new Date(time).toISOString();
}

// Fake Offers service. The same five offers the frontend mock uses. Used while FAKE_OFFERS=true.
@Injectable()
export class FakeOffersClient extends OffersClient {
  private offers: Offer[] = [
    {
      id: 'o_1',
      listingId: 'l_1',
      buyerId: 'u_nadia',
      sellerId: 'u_claire',
      amountCents: 132000,
      creditCost: 1,
      message: 'Can meet Tuesday afternoon.',
      meetupNote: 'Korba Square, Heliopolis',
      status: 'accepted',
      createdAt: daysAgo(2),
    },
    {
      id: 'o_2',
      listingId: 'l_2',
      buyerId: 'u_nadia',
      sellerId: 'u_tariq',
      amountCents: 61000,
      creditCost: 1,
      message: 'Would love to audition the preamp stage.',
      meetupNote: 'Maadi Studio',
      status: 'pending',
      createdAt: daysAgo(5),
    },
    {
      id: 'o_3',
      listingId: 'l_3',
      buyerId: 'u_tariq',
      sellerId: 'u_nadia',
      amountCents: 17500,
      creditCost: 1,
      message: 'Picking up for a client dinner table.',
      meetupNote: 'Zamalek',
      status: 'pending',
      createdAt: daysAgo(1),
    },
    {
      id: 'o_5',
      listingId: 'l_4',
      buyerId: 'u_nadia',
      sellerId: 'u_tariq',
      amountCents: 22500,
      creditCost: 1,
      message: 'Pickup done, thanks.',
      meetupNote: 'Maadi Road 9',
      status: 'completed',
      createdAt: daysAgo(6),
    },
    {
      id: 'o_4',
      listingId: 'l_6',
      buyerId: 'u_nadia',
      sellerId: 'u_claire',
      amountCents: 48000,
      creditCost: 1,
      message: 'Deal completed last month.',
      meetupNote: 'Heliopolis',
      status: 'completed',
      createdAt: daysAgo(12),
    },
  ];

  async getAllOffers(token: string): Promise<Offer[]> {
    return this.offers;
  }
}
