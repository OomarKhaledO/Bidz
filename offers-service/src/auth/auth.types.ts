// What the JWT from the Account service contains.
export type TokenUser = {
  sub: string;
  role: string;
};

// The request after the JwtAuthGuard has checked the token.
export type AuthedRequest = {
  headers: Record<string, string | string[] | undefined>;
  user?: TokenUser;
  token?: string;
};
