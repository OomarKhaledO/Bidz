import {
  ConflictException,
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectModel } from '@nestjs/mongoose';
import { createHmac } from 'node:crypto';
import { isValidObjectId, Model } from 'mongoose';
import { ServiceClient } from '../auth/service-client';
import { CreateDealDto } from './dto/create-deal.dto';
import { CreateReviewDto } from './dto/create-review.dto';
import { Deal, DealDocument, Review, ReviewDocument } from './deal.schema';

const BONUS_CREDITS = 2;

function toDeal(doc: DealDocument) {
  return {
    id: doc.id as string,
    offerId: doc.offerId,
    listingId: doc.listingId,
    buyerId: doc.buyerId,
    sellerId: doc.sellerId,
    amountCents: doc.amountCents,
    status: doc.status,
    buyerConfirmed: doc.buyerConfirmed,
    sellerConfirmed: doc.sellerConfirmed,
    buyerRated: doc.buyerRated,
    sellerRated: doc.sellerRated,
    createdAt: (doc as any).createdAt,
    completedAt: doc.completedAt,
  };
}

function toReview(doc: ReviewDocument) {
  return {
    id: doc.id as string,
    dealId: doc.dealId,
    reviewerId: doc.reviewerId,
    revieweeId: doc.revieweeId,
    rating: doc.rating,
    comment: doc.comment,
    listingTitle: doc.listingTitle,
    createdAt: (doc as any).createdAt,
  };
}

@Injectable()
export class DealsService {
  private readonly logger = new Logger(DealsService.name);

  constructor(
    @InjectModel(Deal.name) private readonly deals: Model<Deal>,
    @InjectModel(Review.name) private readonly reviews: Model<Review>,
    private readonly services: ServiceClient,
    private readonly config: ConfigService,
  ) {}

  private url(name: string) {
    return this.config.get<string>(name + '_SERVICE_URL') ?? '';
  }

  // Helper calls must never undo a deal that already happened, so failures are only logged.
  private async safely(what: string, action: () => Promise<unknown>) {
    try {
      await action();
    } catch (error) {
      this.logger.warn('Could not ' + what);
    }
  }

  private notify(userId: string, title: string, detail: string) {
    return this.safely('send a notification', () =>
      this.services.call('Notification', this.url('NOTIFICATION'), '/notifications', 'POST', { userId, title, detail, link: '/deals' }),
    );
  }

  private async find(id: string) {
    const doc = isValidObjectId(id) ? await this.deals.findById(id).exec() : null;
    if (!doc) throw new NotFoundException('Deal not found.');
    return doc;
  }

  // Backend to backend: the Offers service calls this when an offer is accepted.
  async create(dto: CreateDealDto) {
    const existing = await this.deals.findOne({ offerId: dto.offerId }).exec();
    if (existing) return toDeal(existing); // calling twice must not make two deals
    return toDeal(await this.deals.create(dto));
  }

  async mine(userId: string) {
    const docs = await this.deals.find({ $or: [{ buyerId: userId }, { sellerId: userId }] }).sort({ createdAt: -1, _id: -1 }).exec();
    return docs.map(toDeal);
  }

  // Backend to backend (Administration statistics): every deal.
  async all() {
    return (await this.deals.find().sort({ createdAt: -1 }).exec()).map(toDeal);
  }

  async confirm(id: string, userId: string) {
    const deal = await this.find(id);
    const isBuyer = deal.buyerId === userId;
    if (!isBuyer && deal.sellerId !== userId) throw new ForbiddenException('Only the buyer or the seller of this deal can confirm it.');
    if (deal.status === 'completed') throw new ConflictException('This deal is already completed.');

    if (isBuyer) deal.buyerConfirmed = true;
    else deal.sellerConfirmed = true;

    const bothConfirmed = deal.buyerConfirmed && deal.sellerConfirmed;
    if (bothConfirmed) {
      deal.status = 'completed';
      deal.completedAt = new Date();
    }
    await deal.save();

    if (bothConfirmed) {
      await this.finish(deal);
    } else {
      const other = isBuyer ? deal.sellerId : deal.buyerId;
      await this.notify(other, 'Deal confirmation on ' + deal.listingTitle, 'The other side confirmed. Please confirm your side too.');
    }
    return toDeal(deal);
  }

  // Rule 3: the offer becomes "completed", each side gets +2 credits, both are notified.
  private async finish(deal: DealDocument) {
    await this.safely('tell the Offers service', () => this.sendWebhook(deal.offerId));
    // The item changed hands, so the listing is no longer for sale.
    await this.safely('mark the listing as sold', () =>
      this.services.call('Listing', this.url('LISTING'), '/listings/' + deal.listingId + '/mark-sold', 'POST'),
    );
    for (const userId of [deal.buyerId, deal.sellerId]) {
      await this.safely('give the bonus credits', () =>
        this.services.call('Balance', this.url('BALANCE'), '/balance/internal/earn', 'POST', { userId, amount: BONUS_CREDITS, label: 'Deal completed: ' + deal.listingTitle }),
      );
      await this.notify(userId, 'Deal completed: ' + deal.listingTitle, `Both sides confirmed the handoff, so the item is sold. You earned ${BONUS_CREDITS} credits.`);
    }
  }

  // Webhook: a signed POST to the Offers service. The signature lets Offers trust that it came from here.
  private async sendWebhook(offerId: string) {
    const body = JSON.stringify({ offerId });
    const signature = createHmac('sha256', this.config.get<string>('WEBHOOK_SECRET') ?? '').update(body).digest('hex');
    const response = await fetch(this.url('OFFERS') + '/offers/webhooks/deal-completed', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-signature': signature },
      body,
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) throw new Error('webhook refused');
  }

  async review(id: string, userId: string, dto: CreateReviewDto) {
    const deal = await this.find(id);
    const isBuyer = deal.buyerId === userId;
    if (!isBuyer && deal.sellerId !== userId) throw new ForbiddenException('Only the buyer or the seller of this deal can rate it.');
    // Rule 5: only after the deal is completed, so nobody can rate a stranger.
    if (deal.status !== 'completed') throw new ConflictException('You can rate the other side after the deal is completed.');
    if (isBuyer ? deal.buyerRated : deal.sellerRated) throw new ConflictException('You already rated this deal.');

    const revieweeId = isBuyer ? deal.sellerId : deal.buyerId;
    await this.reviews.create({
      dealId: id,
      reviewerId: userId,
      revieweeId,
      rating: dto.rating,
      comment: dto.comment?.trim() || 'No comment.',
      listingTitle: deal.listingTitle,
    });
    if (isBuyer) deal.buyerRated = true;
    else deal.sellerRated = true;
    await deal.save();

    await this.updateAccountRating(revieweeId);
    return toDeal(deal);
  }

  // Rule 7: the rated member's average and count live in the Account service.
  private async updateAccountRating(userId: string) {
    const all = await this.reviews.find({ revieweeId: userId }).exec();
    const average = all.reduce((sum, r) => sum + r.rating, 0) / all.length;
    await this.safely('update the member rating', () =>
      this.services.call('Account', this.url('ACCOUNT'), '/users/' + userId + '/rating', 'PATCH', {
        rating: Math.round(average * 100) / 100,
        reviewCount: all.length,
      }),
    );
  }

  async reviewsFor(revieweeId: string) {
    return (await this.reviews.find({ revieweeId }).sort({ createdAt: -1, _id: -1 }).exec()).map(toReview);
  }
}
