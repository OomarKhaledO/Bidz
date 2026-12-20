import { createListingSchema, updateListingSchema } from './listings.dto';

describe('listing schemas', () => {
  const camera = {
    title: 'Leica M3',
    category: 'Cameras & Optics',
    condition: 'Very Good',
    priceCents: 145000,
    location: 'Heliopolis, Cairo',
    summary: 'Shutter speeds accurate.',
  };

  it('accepts a listing without history or photos', () => {
    expect(createListingSchema.parse(camera)).toMatchObject({
      history: '',
      images: [],
    });
  });

  it.each([
    { priceCents: 0 },
    { priceCents: -5 },
    { priceCents: 19.99 },
    { category: 'Cars' },
    { condition: 'used' },
    { images: ['javascript:alert(1)'] },
  ])('rejects %j', (change) => {
    const result = createListingSchema.safeParse({ ...camera, ...change });
    expect(result.success).toBe(false);
  });

  it.each(['sellerId', 'featured', 'offerCount'])(
    'does not let a client set %s',
    (field) => {
      const extra = { [field]: 1 };
      expect(
        createListingSchema.safeParse({ ...camera, ...extra }).success,
      ).toBe(false);
      expect(updateListingSchema.safeParse(extra).success).toBe(false);
    },
  );
});
