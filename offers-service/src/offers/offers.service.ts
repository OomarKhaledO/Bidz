import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { FindOptionsWhere, QueryFailedError, Repository } from 'typeorm';
import { ListingClient } from '../listings/listing-client';
import { Offer, OfferStatus } from './offer.entity';
import type {
  PageQuery,
  PlaceOfferDto,
  ReceivedOffersQuery,
} from './offers.dto';

@Injectable()
export class OffersService {
  constructor(
    @InjectRepository(Offer)
    private readonly offers: Repository<Offer>,
    private readonly listingClient: ListingClient,
  ) {}

  async place(buyerId: string, dto: PlaceOfferDto): Promise<Offer> {
    const { sellerId } = await this.requireActiveListing(dto.listingId);
    if (sellerId === buyerId) {
      throw new ForbiddenException(
        'You cannot make an offer on your own listing',
      );
    }
    if (
      await this.offers.existsBy({
        listingId: dto.listingId,
        status: 'accepted',
      })
    ) {
      throw new ConflictException('This listing already has an accepted offer');
    }
    return this.orConflict(
      this.offers.save(this.offers.create({ ...dto, buyerId, sellerId })),
      'You already have a pending offer on this listing',
    );
  }

  findSent(buyerId: string, query: PageQuery) {
    return this.findPage({ buyerId }, query);
  }

  findReceived(sellerId: string, query: ReceivedOffersQuery) {
    const { listingId } = query;
    return this.findPage({ sellerId, ...(listingId && { listingId }) }, query);
  }

  /** Only the buyer and the seller can see an offer. */
  async findOne(id: string, userId: string): Promise<Offer> {
    const offer = await this.offers.findOneBy({ id });
    if (!offer || ![offer.buyerId, offer.sellerId].includes(userId)) {
      throw new NotFoundException('Offer not found');
    }
    return offer;
  }

  async withdraw(id: string, userId: string): Promise<Offer> {
    const offer = await this.findOne(id, userId);
    if (offer.buyerId !== userId) {
      throw new ForbiddenException('Only the buyer can withdraw an offer');
    }
    return this.close(id, 'withdrawn');
  }

  async reject(id: string, userId: string): Promise<Offer> {
    await this.requireSeller(id, userId);
    return this.close(id, 'rejected');
  }

  async accept(id: string, userId: string): Promise<Offer> {
    const { listingId } = await this.requireSeller(id, userId);
    await this.requireActiveListing(listingId);
    const accepted = await this.orConflict(
      this.close(id, 'accepted'),
      'This listing already has an accepted offer',
    );
    await this.offers.update(
      { listingId, status: 'pending' },
      { status: 'rejected' },
    );
    return accepted;
  }

  private async requireSeller(id: string, userId: string): Promise<Offer> {
    const offer = await this.findOne(id, userId);
    if (offer.sellerId !== userId) {
      throw new ForbiddenException('Only the seller can respond to an offer');
    }
    return offer;
  }

  private async requireActiveListing(listingId: string) {
    const listing = await this.listingClient.findOne(listingId);
    if (listing.status !== 'active') {
      throw new ConflictException('This listing is no longer available');
    }
    return listing;
  }

  // Updates only a pending offer, so a withdrawal and an acceptance sent at the
  // same moment can't both succeed.
  private async close(id: string, status: OfferStatus): Promise<Offer> {
    const { affected } = await this.offers.update(
      { id, status: 'pending' },
      { status },
    );
    if (!affected) {
      throw new ConflictException('This offer is no longer pending');
    }
    return this.offers.findOneByOrFail({ id });
  }

  private async orConflict<T>(work: Promise<T>, message: string): Promise<T> {
    try {
      return await work;
    } catch (error) {
      if (
        error instanceof QueryFailedError &&
        error.message.includes('UNIQUE')
      ) {
        throw new ConflictException(message);
      }
      throw error;
    }
  }

  private async findPage(
    where: FindOptionsWhere<Offer>,
    { page, limit }: PageQuery,
  ) {
    const [items, total] = await this.offers.findAndCount({
      where,
      // The id breaks ties, so no offer repeats or goes missing across pages.
      order: { createdAt: 'DESC', id: 'ASC' },
      skip: (page - 1) * limit,
      take: limit,
    });
    return { items, total, page, limit };
  }
}
