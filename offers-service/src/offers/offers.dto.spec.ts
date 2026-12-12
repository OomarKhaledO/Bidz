import { placeOfferSchema } from './offers.dto';

describe('offer schemas', () => {
  const offer = {
    listingId: '7f0c5a52-3c1e-4f0e-9d55-0d6f3b8f2a11',
    amountCents: 120000,
  };

  it('accepts a complete offer', () => {
    expect(placeOfferSchema.safeParse(offer).success).toBe(true);
  });

  it.each([0, -5, 19.99])('rejects an amount of %p cents', (amountCents) => {
    const result = placeOfferSchema.safeParse({ ...offer, amountCents });
    expect(result.success).toBe(false);
  });

  it('does not let a client choose the buyer or status', () => {
    for (const extra of [{ buyerId: 'x' }, { status: 'accepted' }]) {
      expect(placeOfferSchema.safeParse({ ...offer, ...extra }).success).toBe(
        false,
      );
    }
  });
});
