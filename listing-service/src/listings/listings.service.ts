import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, QueryFilter, SortOrder, UpdateQuery } from 'mongoose';
import type { Caller } from '../jwt-auth.provider';
import { Listing } from './listing.schema';
import type { ListingDocument } from './listing.schema';
import type {
  BrowseQuery,
  CreateListingDto,
  UpdateListingDto,
} from './listings.dto';

const SORTS: Record<BrowseQuery['sort'], Record<string, SortOrder>> = {
  featured: { featured: -1 },
  'price-asc': { priceCents: 1 },
  'price-desc': { priceCents: -1 },
  offers: { offerCount: -1 },
};
const NEWEST_FIRST: Record<string, SortOrder> = { createdAt: -1, _id: -1 };

@Injectable()
export class ListingsService {
  constructor(
    @InjectModel(Listing.name)
    private readonly listings: Model<Listing>,
  ) {}

  browse(query: BrowseQuery): Promise<ListingDocument[]> {
    const { q, category, condition, location, maxPriceCents, sort } = query;
    const filter: QueryFilter<Listing> = { status: 'active' };
    if (q) {
      const text = containing(q);
      filter.$or = [{ title: text }, { summary: text }, { category: text }];
    }
    if (category) {
      filter.category = category as Listing['category'];
    }
    if (condition) {
      filter.condition = condition as Listing['condition'];
    }
    if (location) {
      filter.location = containing(location);
    }
    if (maxPriceCents) {
      filter.priceCents = { $lte: maxPriceCents };
    }
    return this.listings
      .find(filter)
      .sort({ ...SORTS[sort], ...NEWEST_FIRST })
      .exec();
  }

  findMine(sellerId: string): Promise<ListingDocument[]> {
    return this.listings
      .find({ sellerId, status: { $ne: 'removed' } })
      .sort(NEWEST_FIRST)
      .exec();
  }

  findAll(): Promise<ListingDocument[]> {
    return this.listings.find().sort(NEWEST_FIRST).exec();
  }

  /** A removed listing is hidden from everyone except an admin. */
  async findOne(id: string, caller: Caller | null): Promise<ListingDocument> {
    const listing = isId(id) ? await this.listings.findById(id) : null;
    if (
      !listing ||
      (listing.status === 'removed' && caller?.role !== 'admin')
    ) {
      throw new NotFoundException('Listing not found.');
    }
    return listing;
  }

  create(sellerId: string, dto: CreateListingDto): Promise<ListingDocument> {
    const { history, ...fields } = dto;
    return this.listings.create({
      ...fields,
      sellerId,
      specs: {
        History: history || 'Member-verified personal collection',
        Included: 'As photographed',
        Meetup: dto.location,
      },
    });
  }

  async update(
    id: string,
    caller: Caller,
    changes: UpdateListingDto,
  ): Promise<ListingDocument> {
    const listing = await this.findOne(id, caller);
    if (listing.sellerId === caller.id) {
      return this.updateOwn(id, caller, { $set: changes });
    }
    // An admin may remove and restore anyone's listing, but not rewrite it.
    const onlyStatus = Object.keys(changes).every((key) => key === 'status');
    if (caller.role !== 'admin' || !onlyStatus) {
      throw new ForbiddenException('You can only manage your own listings.');
    }
    return this.save({ _id: id }, { $set: changes });
  }

  async remove(id: string, caller: Caller): Promise<void> {
    await this.updateOwn(id, caller, { $set: { status: 'removed' } });
  }

  async ask(
    id: string,
    caller: Caller,
    question: string,
  ): Promise<ListingDocument> {
    await this.findOne(id, caller);
    return this.save(
      { _id: id },
      { $push: { qa: { author: caller.name, question } } },
    );
  }

  async answer(
    id: string,
    questionId: string,
    caller: Caller,
    answer: string,
  ): Promise<ListingDocument> {
    const listing = await this.findOwn(id, caller);
    if (!listing.qa.some(({ _id }) => _id.toString() === questionId)) {
      throw new NotFoundException('Question not found.');
    }
    return this.save(
      { _id: id, 'qa._id': questionId },
      { $set: { 'qa.$.answer': answer } },
    );
  }

  async countOffer(id: string): Promise<ListingDocument> {
    await this.findOne(id, null);
    return this.save({ _id: id }, { $inc: { offerCount: 1 } });
  }

  private async findOwn(id: string, caller: Caller): Promise<ListingDocument> {
    const listing = await this.findOne(id, caller);
    if (listing.sellerId !== caller.id) {
      throw new ForbiddenException('You can only manage your own listings.');
    }
    return listing;
  }

  // The status is checked again in the update itself, so a seller can't bring a
  // listing back if an admin removes it at the same moment.
  private async updateOwn(
    id: string,
    caller: Caller,
    update: UpdateQuery<Listing>,
  ): Promise<ListingDocument> {
    await this.findOwn(id, caller);
    const visible =
      caller.role === 'admin' ? {} : { status: { $ne: 'removed' as const } };
    return this.save({ _id: id, ...visible }, update);
  }

  private async save(
    filter: QueryFilter<Listing>,
    update: UpdateQuery<Listing>,
  ): Promise<ListingDocument> {
    const listing = await this.listings.findOneAndUpdate(filter, update, {
      returnDocument: 'after',
    });
    if (!listing) {
      throw new NotFoundException('Listing not found.');
    }
    return listing;
  }
}

function isId(text: string): boolean {
  return /^[0-9a-f]{24}$/i.test(text);
}

/** Matches text anywhere, ignoring case. Special characters are taken literally. */
function containing(text: string): RegExp {
  return new RegExp(text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
}
