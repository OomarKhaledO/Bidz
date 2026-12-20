import { Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { AccountsClient } from '../clients/accounts.client';
import { DealsClient } from '../clients/deals.client';
import { ListingsClient } from '../clients/listings.client';
import { PublicStats } from './public-stats.types';

// The answer is kept for this long (in milliseconds), so many visitors
// do not mean many calls to the other services.
const KEEP_FOR = 30000;

@Injectable()
export class PublicStatsService {
  private lastStats: PublicStats | null = null;
  private lastTime = 0;

  constructor(
    private readonly jwtService: JwtService,
    private readonly accountsClient: AccountsClient,
    private readonly listingsClient: ListingsClient,
    private readonly dealsClient: DealsClient,
  ) {}

  async getPublicStats(): Promise<PublicStats> {
    // Use the kept answer when it is still fresh.
    const age = Date.now() - this.lastTime;
    if (this.lastStats && age < KEEP_FOR) {
      return this.lastStats;
    }

    // A visitor has no token. The other services only answer an admin,
    // so this service signs a token of its own. It is valid for one minute.
    const token = await this.jwtService.signAsync(
      { sub: 'administration-service', role: 'admin' },
      { expiresIn: 60 },
    );

    const users = await this.accountsClient.getAllUsers(token);
    const listings = await this.listingsClient.getAllListings(token);
    const deals = await this.dealsClient.getAllDeals(token);

    const stats: PublicStats = {
      members: this.countMembers(users),
      activeListings: this.countByStatus(listings, 'active'),
      completedDeals: this.countByStatus(deals, 'completed'),
      updatedAt: new Date().toISOString(),
    };

    this.lastStats = stats;
    this.lastTime = Date.now();
    return stats;
  }

  // Counts the people with the role member. Admins are not counted.
  private countMembers(users: { role: string }[]): number {
    let count = 0;
    for (const user of users) {
      if (user.role === 'member') {
        count = count + 1;
      }
    }
    return count;
  }

  // Counts the items that have the given status.
  private countByStatus(items: { status: string }[], status: string): number {
    let count = 0;
    for (const item of items) {
      if (item.status === status) {
        count = count + 1;
      }
    }
    return count;
  }
}
