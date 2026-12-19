import { User } from './user.types';

// What the Administration service needs from the Account service.
// There is a fake version and a real version. ClientsModule picks one from .env.
export abstract class AccountsClient {
  // Gives every member (and admin) in the User format.
  abstract getAllUsers(token: string): Promise<User[]>;

  // Changes the status of a member: "suspended" or "active".
  // Gives the updated user, or null when there is no such user.
  abstract setStatus(id: string, status: string, token: string): Promise<User | null>;
}
