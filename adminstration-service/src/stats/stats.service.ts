import { Injectable } from '@nestjs/common';
import { AccountsClient } from '../clients/accounts.client';
import { DealsClient } from '../clients/deals.client';
import { ListingsClient } from '../clients/listings.client';
import { OffersClient } from '../clients/offers.client';
import { ReportsService } from '../reports/reports.service';

// The numbers in the format from CONTRACT.md (section 9).
export type Stats = {
  users: number;
  suspendedUsers: number;
  activeListings: number;
  soldListings: number;
  removedListings: number;
  offers: number;
  pendingOffers: number;
  deals: number;
  completedDeals: number;
  openReports: number;
};

@Injectable()
export class StatsService {
  constructor(
    private readonly accountsClient: AccountsClient,
    private readonly listingsClient: ListingsClient,
    private readonly offersClient: OffersClient,
    private readonly dealsClient: DealsClient,
    private readonly reportsService: ReportsService,
  ) {}

  // Asks each service for its data and counts it.
  async getStats(token: string): Promise<Stats> {
    const users = await this.accountsClient.getAllUsers(token);
    const listings = await this.listingsClient.getAllListings(token);
    const offers = await this.offersClient.getAllOffers(token);
    const deals = await this.dealsClient.getAllDeals(token);
    const openReports = await this.reportsService.countOpenReports();

    return {
      users: users.length,
      suspendedUsers: this.countByStatus(users, 'suspended'),
      activeListings: this.countByStatus(listings, 'active'),
      soldListings: this.countByStatus(listings, 'sold'),
      removedListings: this.countByStatus(listings, 'removed'),
      offers: offers.length,
      pendingOffers: this.countByStatus(offers, 'pending'),
      deals: deals.length,
      completedDeals: this.countByStatus(deals, 'completed'),
      openReports: openReports,
    };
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
