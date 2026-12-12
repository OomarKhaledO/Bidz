import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { FindOptionsWhere, Repository } from 'typeorm';
import { Listing } from './listing.entity';
import type {
  CreateListingDto,
  PageQuery,
  UpdateListingDto,
} from './listings.dto';

@Injectable()
export class ListingsService {
  constructor(
    @InjectRepository(Listing)
    private readonly listings: Repository<Listing>,
  ) {}

  create(sellerId: string, dto: CreateListingDto): Promise<Listing> {
    return this.listings.save(this.listings.create({ ...dto, sellerId }));
  }

  findActive(query: PageQuery) {
    return this.findPage({ status: 'active' }, query);
  }

  findBySeller(sellerId: string, query: PageQuery) {
    return this.findPage({ sellerId }, query);
  }

  async findOne(id: string): Promise<Listing> {
    const listing = await this.listings.findOneBy({ id });
    if (!listing) {
      throw new NotFoundException('Listing not found');
    }
    return listing;
  }

  async update(
    id: string,
    sellerId: string,
    changes: UpdateListingDto,
  ): Promise<Listing> {
    const listing = await this.findOwn(id, sellerId);
    return this.listings.save(Object.assign(listing, changes));
  }

  async remove(id: string, sellerId: string): Promise<void> {
    await this.findOwn(id, sellerId);
    await this.listings.delete(id);
  }

  private async findOwn(id: string, sellerId: string): Promise<Listing> {
    const listing = await this.findOne(id);
    if (listing.sellerId !== sellerId) {
      throw new ForbiddenException('This listing belongs to another seller');
    }
    return listing;
  }

  private async findPage(
    where: FindOptionsWhere<Listing>,
    { page, limit }: PageQuery,
  ) {
    const [items, total] = await this.listings.findAndCount({
      where,
      // The id breaks ties, so no listing repeats or goes missing across pages.
      order: { createdAt: 'DESC', id: 'ASC' },
      skip: (page - 1) * limit,
      take: limit,
    });
    return { items, total, page, limit };
  }
}
