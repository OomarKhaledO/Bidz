import { signUpSchema, updateAccountSchema } from './accounts.dto';

describe('account schemas', () => {
  it('normalizes the email', () => {
    const dto = signUpSchema.parse({
      email: '  Sara@Example.COM ',
      displayName: 'Sara',
      password: 'a long password',
    });
    expect(dto.email).toBe('sara@example.com');
  });

  it('rejects a short password', () => {
    const result = signUpSchema.safeParse({
      email: 'sara@example.com',
      displayName: 'Sara',
      password: 'short',
    });
    expect(result.success).toBe(false);
  });

  it('refuses fields that are not editable', () => {
    expect(updateAccountSchema.safeParse({ id: 'x' }).success).toBe(false);
  });
});
