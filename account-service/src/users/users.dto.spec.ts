import { idsSchema, registerSchema, updateMeSchema } from './users.dto';

describe('user schemas', () => {
  const sara = {
    name: 'Sara',
    email: '  Sara@Example.COM ',
    password: '12345678',
    location: 'Maadi, Cairo',
  };

  it('normalizes the email', () => {
    expect(registerSchema.parse(sara).email).toBe('sara@example.com');
  });

  it('explains a short password in plain words', () => {
    const result = registerSchema.safeParse({ ...sara, password: 'short' });
    expect(result.error?.issues.map((issue) => issue.message)).toEqual([
      'Use a password of at least 8 characters.',
    ]);
  });

  it('refuses fields that are not editable', () => {
    const changes = { bio: 'hi', role: 'admin' };
    expect(updateMeSchema.safeParse(changes).success).toBe(false);
  });

  it('splits ids and drops what cannot be one', () => {
    const id = 'a'.repeat(24);
    expect(idsSchema.parse(`${id},nonsense,`)).toEqual([id]);
  });
});
