import { BadGatewayException } from '@nestjs/common';
import { AccountsClient } from './accounts.client';
import { callService, fixId } from './service-call';
import { User } from './user.types';

// The real Account service. Used when FAKE_ACCOUNTS=false.
//
// The Account service must offer these calls to a token with role = admin:
//   GET   /users/all              (every user in the full User format, with role and status)
//   PATCH /users/:id/status       { status }  ("suspended" or "active")
export class RealAccountsClient extends AccountsClient {
  constructor(private readonly baseUrl: string) {
    super();
  }

  async getAllUsers(token: string): Promise<User[]> {
    const result = await callService('Account', this.baseUrl, '/users/all', token);

    if (result.status >= 400) {
      throw new BadGatewayException('The Account service could not give the members.');
    }

    // The list is either a plain array or { items: [...] }.
    let items: any[] = [];
    if (Array.isArray(result.data)) {
      items = result.data;
    } else if (result.data && Array.isArray(result.data.items)) {
      items = result.data.items;
    }

    const users: User[] = [];
    for (const item of items) {
      users.push(fixId(item) as User);
    }
    return users;
  }

  async setStatus(id: string, status: string, token: string): Promise<User | null> {
    const result = await callService(
      'Account',
      this.baseUrl,
      '/users/' + id + '/status',
      token,
      'PATCH',
      { status: status },
    );

    if (result.status === 404) {
      return null;
    }
    if (result.status >= 400) {
      throw new BadGatewayException('The Account service could not change the member.');
    }

    return fixId(result.data) as User;
  }
}
