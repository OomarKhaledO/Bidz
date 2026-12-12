import {
  createListingSchema,
  pageSchema,
  updateListingSchema,
} from './listings.dto';

describe('listing schemas', () => {
  const bike = {
    title: 'Road bike',
    description: 'Ridden twice',
    priceCents: 150000,
    category: 'sports',
    condition: 'used',
  };

  it('accepts a complete listing', () => {
    expect(createListingSchema.safeParse(bike).success).toBe(true);
  });

  it.each([0, -5, 19.99])('rejects a price of %p cents', (priceCents) => {
    const result = createListingSchema.safeParse({ ...bike, priceCents });
    expect(result.success).toBe(false);
  });

  it('does not let a client choose the seller', () => {
    const sellerId = 'someone-else';
    expect(createListingSchema.safeParse({ ...bike, sellerId }).success).toBe(
      false,
    );
    expect(updateListingSchema.safeParse({ sellerId }).success).toBe(false);
  });

  it('defaults to the first page of 20', () => {
    expect(pageSchema.parse({})).toEqual({ page: 1, limit: 20 });
  });
});
