import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { AccountsClient } from '../clients/accounts.client';
import { User } from '../clients/user.types';

@Injectable()
export class AdminUsersService {
  constructor(private readonly accountsClient: AccountsClient) {}

  // Every member and admin.
  async getAllUsers(token: string) {
    return this.accountsClient.getAllUsers(token);
  }

  // The admin suspends a member. A suspended member cannot sign in.
  async suspendUser(id: string, token: string) {
    const user = await this.findUser(id, token);

    if (user.role === 'admin') {
      throw new BadRequestException('You cannot suspend an admin.');
    }
    if (user.status === 'suspended') {
      throw new ConflictException('This member is already suspended.');
    }

    return this.changeStatus(id, 'suspended', token);
  }

  // The admin lets a suspended member sign in again.
  async reinstateUser(id: string, token: string) {
    const user = await this.findUser(id, token);

    if (user.status !== 'suspended') {
      throw new ConflictException('This member is not suspended.');
    }

    return this.changeStatus(id, 'active', token);
  }

  // Looks for one user in the full list. Gives 404 when there is none.
  private async findUser(id: string, token: string): Promise<User> {
    const users = await this.accountsClient.getAllUsers(token);
    for (const user of users) {
      if (user.id === id) {
        return user;
      }
    }
    throw new NotFoundException('User not found.');
  }

  private async changeStatus(id: string, status: string, token: string) {
    const updated = await this.accountsClient.setStatus(id, status, token);
    if (!updated) {
      throw new NotFoundException('User not found.');
    }
    return updated;
  }
}
