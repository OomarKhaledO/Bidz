import { z } from 'zod';

const email = z.string().trim().toLowerCase().pipe(z.email());
const displayName = z.string().trim().min(1).max(50);
const newPassword = z.string().min(12).max(128);

export const signUpSchema = z.object({
  email,
  displayName,
  password: newPassword,
});
export type SignUpDto = z.infer<typeof signUpSchema>;

export const signInSchema = z.object({ email, password: z.string() });
export type SignInDto = z.infer<typeof signInSchema>;

export const updateAccountSchema = z
  .strictObject({ email, displayName })
  .partial();
export type UpdateAccountDto = z.infer<typeof updateAccountSchema>;

export const changePasswordSchema = z.object({
  currentPassword: z.string(),
  newPassword,
});
export type ChangePasswordDto = z.infer<typeof changePasswordSchema>;
