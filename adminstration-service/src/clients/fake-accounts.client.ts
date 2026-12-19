import { Injectable } from '@nestjs/common';
import { AccountsClient } from './accounts.client';
import { makeFakeUsers } from './fake-accounts.data';
import { User } from './user.types';

// Fake Account service. It keeps five users in memory. Used while FAKE_ACCOUNTS=true.
// The data is lost when the service restarts.
@Injectable()
export class FakeAccountsClient extends AccountsClient {
  private users: User[] = makeFakeUsers();

  async getAllUsers(token: string): Promise<User[]> {
    return this.users;
  }

  async setStatus(id: string, status: string, token: string): Promise<User | null> {
    for (const user of this.users) {
      if (user.id === id) {
        user.status = status;
        return user;
      }
    }
    return null;
  }
}
