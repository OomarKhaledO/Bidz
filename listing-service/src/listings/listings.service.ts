import { ForbiddenException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import type { TokenUser } from '../auth/auth.types';
import { CreateListingDto } from './dto/create-listing.dto';
import { SearchListingsDto } from './dto/search-listings.dto';
import { UpdateListingDto } from './dto/update-listing.dto';
import { Listing, ListingDocument } from './listing.schema';

// Turns a stored listing into the shape the contract describes.
function toListing(doc: ListingDocument) {
  return {
    id: doc.id as string,
    title: doc.title,
    category: doc.category,
    condition: doc.condition,
    priceCents: doc.priceCents,
    currency: doc.currency,
    location: doc.location,
    sellerId: doc.sellerId,
    featured: doc.featured,
    offerCount: doc.offerCount,
    images: doc.images,
    summary: doc.summary,
    specs: doc.specs,
    qa: doc.qa.map((q: any) => ({ id: q.id as string, author: q.author, question: q.question, answer: q.answer })),
    status: doc.status,
    createdAt: (doc as any).createdAt,
  };
}

const escapeRegex = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

@Injectable()
export class ListingsService {
  private readonly logger = new Logger(ListingsService.name);

  constructor(
    @InjectModel(Listing.name) private readonly model: Model<Listing>,
    private readonly config: ConfigService,
  ) {}

  async search(filters: SearchListingsDto) {
    const query: Record<string, any> = { status: 'active' };
    if (filters.q) {
      const re = new RegExp(escapeRegex(filters.q), 'i');
      query.$or = [{ title: re }, { summary: re }, { category: re }];
    }
    if (filters.category) query.category = filters.category;
    if (filters.condition) query.condition = filters.condition;
    if (filters.location) query.location = new RegExp(escapeRegex(filters.location), 'i');
    if (filters.maxPriceCents !== undefined) query.priceCents = { $lte: filters.maxPriceCents };

    const sorts: Record<string, any> = {
      'price-asc': { priceCents: 1 },
      'price-desc': { priceCents: -1 },
      offers: { offerCount: -1, createdAt: -1 },
    };
    const sort = sorts[filters.sort ?? ''] ?? { featured: -1, createdAt: -1 };
    return (await this.model.find(query).sort(sort).exec()).map(toListing);
  }

  // For the public pages (no sign-in): active listings only, featured first.
  async publicActive(sellerId?: string) {
    const query: Record<string, any> = { status: 'active' };
    if (sellerId) query.sellerId = sellerId;
    const docs = await this.model.find(query).sort({ featured: -1, createdAt: -1 }).limit(24).exec();
    return docs.map(toListing);
  }

  async mine(sellerId: string) {
    const docs = await this.model.find({ sellerId, status: { $ne: 'removed' } }).sort({ createdAt: -1 }).exec();
    return docs.map(toListing);
  }

  // Backend to backend (Administration): every listing, any status.
  async all() {
    return (await this.model.find().sort({ createdAt: -1 }).exec()).map(toListing);
  }

  private async find(id: string) {
    const doc = await this.model.findById(id).exec();
    if (!doc) throw new NotFoundException('Listing not found.');
    return doc;
  }

  async getOne(id: string, user: TokenUser) {
    const doc = await this.find(id);
    if (doc.status === 'removed' && user.role !== 'admin') {
      throw new NotFoundException('Listing not found.');
    }
    return toListing(doc);
  }

  async create(sellerId: string, dto: CreateListingDto) {
    const { history, ...rest } = dto;
    const doc = await this.model.create({
      ...rest,
      summary: dto.summary ?? '',
      images: dto.images ?? [],
      sellerId,
      specs: history ? { History: history } : {},
    });
    return toListing(doc);
  }

  async update(id: string, user: TokenUser, dto: UpdateListingDto) {
    const doc = await this.find(id);
    // The seller owns the listing. An admin may also change it (remove or restore).
    if (doc.sellerId !== user.sub && user.role !== 'admin') {
      throw new ForbiddenException('Only the seller can change this listing.');
    }
    // DTO fields that were not sent are undefined: skip them so they don't blank the listing.
    Object.assign(doc, Object.fromEntries(Object.entries(dto).filter(([, v]) => v !== undefined)));
    return toListing(await doc.save());
  }

  remove(id: string, user: TokenUser) {
    return this.update(id, user, { status: 'removed' });
  }

  async ask(id: string, user: TokenUser, token: string, question: string) {
    const doc = await this.find(id);
    if (doc.status === 'removed') throw new NotFoundException('Listing not found.');
    doc.qa.push({ author: await this.nameOf(user.sub, token), question, answer: '' });
    return toListing(await doc.save());
  }

  async answer(id: string, questionId: string, user: TokenUser, answer: string) {
    const doc = await this.find(id);
    if (doc.sellerId !== user.sub) throw new ForbiddenException('Only the seller can answer questions.');
    const question = (doc.qa as any).id(questionId);
    if (!question) throw new NotFoundException('Question not found.');
    question.answer = answer;
    return toListing(await doc.save());
  }

  // Backend to backend (Deal): both sides confirmed, so the item is sold.
  async markSold(id: string) {
    const doc = await this.model.findByIdAndUpdate(id, { status: 'sold' }, { new: true }).exec();
    if (!doc) throw new NotFoundException('Listing not found.');
    return toListing(doc);
  }

  // Backend to backend (Offers): one more offer was placed on this listing.
  async offerPlaced(id: string) {
    const doc = await this.model.findByIdAndUpdate(id, { $inc: { offerCount: 1 } }, { new: true }).exec();
    if (!doc) throw new NotFoundException('Listing not found.');
    return toListing(doc);
  }

  // The JWT only has the user id, so ask the Account service for the display name.
  private async nameOf(userId: string, token: string): Promise<string> {
    const url = this.config.get<string>('ACCOUNT_SERVICE_URL') ?? 'http://localhost:3001';
    try {
      const res = await fetch(`${url}/users?ids=${userId}`, { headers: { Authorization: 'Bearer ' + token } });
      const users = (await res.json()) as { name?: string }[];
      if (users[0]?.name) return users[0].name;
    } catch (error) {
      this.logger.warn('Account service not reachable, using a generic author name.');
    }
    return 'Member';
  }
}
