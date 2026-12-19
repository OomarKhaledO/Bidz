import { ConflictException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { ListingsClient } from '../clients/listings.client';
import { NotificationsClient } from '../clients/notifications.client';
import { ReportsService } from '../reports/reports.service';

@Injectable()
export class AdminListingsService {
  private readonly logger = new Logger(AdminListingsService.name);

  constructor(
    private readonly listingsClient: ListingsClient,
    private readonly notificationsClient: NotificationsClient,
    private readonly reportsService: ReportsService,
  ) {}

  // Every listing, including removed and sold ones.
  async getAllListings(token: string) {
    return this.listingsClient.getAllListings(token);
  }

  // The admin removes a listing.
  async removeListing(id: string, token: string) {
    const listing = await this.listingsClient.getListing(id, token);
    if (!listing) {
      throw new NotFoundException('Listing not found.');
    }
    if (listing.status === 'removed') {
      throw new ConflictException('This listing is already removed.');
    }

    // Step 1: change the status in the Listing service.
    const updated = await this.listingsClient.setStatus(id, 'removed', token);
    if (!updated) {
      throw new NotFoundException('Listing not found.');
    }

    // Step 2: the open reports about this listing are now actioned.
    await this.reportsService.closeReportsForListing(id);

    // Step 3: tell the seller.
    await this.tellSeller(listing.sellerId, listing.title, token);

    return updated;
  }

  // The admin puts a removed listing back.
  async restoreListing(id: string, token: string) {
    const listing = await this.listingsClient.getListing(id, token);
    if (!listing) {
      throw new NotFoundException('Listing not found.');
    }
    if (listing.status !== 'removed') {
      throw new ConflictException('This listing is not removed.');
    }

    const updated = await this.listingsClient.setStatus(id, 'active', token);
    if (!updated) {
      throw new NotFoundException('Listing not found.');
    }
    return updated;
  }

  // The listing is already removed at this point, so a failed notification must not
  // make the whole request fail. We only write the problem in the log.
  private async tellSeller(sellerId: string, listingTitle: string, token: string) {
    try {
      await this.notificationsClient.notify(
        sellerId,
        'Your listing was removed',
        'An admin removed "' + listingTitle + '".',
        '/listings',
        token,
      );
    } catch (error) {
      this.logger.warn('Could not notify the seller ' + sellerId + ' about the removed listing.');
    }
  }
}
