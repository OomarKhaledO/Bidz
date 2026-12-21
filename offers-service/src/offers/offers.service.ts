import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  HttpException,
  Injectable,
  Logger,
  NotFoundException,
  OnModuleInit,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectModel } from '@nestjs/mongoose';
import { isValidObjectId, Model } from 'mongoose';
import { ServiceClient } from '../auth/service-client';
import { PlaceOfferDto } from './dto/place-offer.dto';
import { Offer, OfferDocument } from './offer.schema';

const CREDIT_COST = 1;

function toOffer(doc: OfferDocument) {
  return {
    id: doc.id as string,
    listingId: doc.listingId,
    buyerId: doc.buyerId,
    sellerId: doc.sellerId,
    amountCents: doc.amountCents,
    creditCost: doc.creditCost,
    message: doc.message,
    meetupNote: doc.meetupNote,
    status: doc.status,
    createdAt: (doc as any).createdAt,
  };
}

// MongoDB's answer when a unique index refuses a write.
const isDuplicate = (error: unknown) => (error as { code?: number })?.code === 11000;

const dollars = (cents: number) => '$' + (cents / 100).toLocaleString('en-US');

@Injectable()
export class OffersService implements OnModuleInit {
  private readonly logger = new Logger(OffersService.name);

  constructor(
    @InjectModel(Offer.name) private readonly model: Model<Offer>,
    private readonly services: ServiceClient,
    private readonly config: ConfigService,
  ) {}

  // The unique indexes carry rules 4 and 8, so they must exist before the first request.
  async onModuleInit() {
    await this.model.createIndexes();
  }

  private url(name: string) {
    return this.config.get<string>(name + '_SERVICE_URL') ?? '';
  }

  // A notification must never make the real action fail.
  private async notify(userId: string, title: string, detail: string, link: string) {
    try {
      await this.services.call('Notification', this.url('NOTIFICATION'), '/notifications', 'POST', { userId, title, detail, link });
    } catch (error) {
      this.logger.warn('Could not send a notification: ' + title);
    }
  }

  private async balance(action: 'spend' | 'refund', userId: string, label: string) {
    const result = await this.services.call('Balance', this.url('BALANCE'), '/balance/internal/' + action, 'POST', { userId, amount: CREDIT_COST, label });
    if (result.status === 402) {
      throw new HttpException({ statusCode: 402, message: 'You need at least 1 credit to place an offer. Add balance first.' }, 402);
    }
    if (result.status >= 400) throw new HttpException({ statusCode: 502, message: 'The Balance service could not complete this.' }, 502);
  }

  private async find(id: string) {
    const doc = isValidObjectId(id) ? await this.model.findById(id).exec() : null;
    if (!doc) throw new NotFoundException('Offer not found.');
    return doc;
  }

  async place(buyerId: string, dto: PlaceOfferDto) {
    // Rules 1 and 2: the listing must be active and must not be the buyer's own.
    const found = await this.services.call('Listing', this.url('LISTING'), '/listings/' + encodeURIComponent(dto.listingId));
    const listing = found.data;
    if (found.status === 404 || found.status === 400 || !listing || listing.status !== 'active') {
      throw new NotFoundException('This listing is not available any more.');
    }
    if (found.status >= 400) throw new HttpException({ statusCode: 502, message: 'The Listing service could not give the listing.' }, 502);
    if (listing.sellerId === buyerId) throw new BadRequestException('You cannot make an offer on your own listing.');

    // Rule 4: one pending offer per buyer per listing.
    if (await this.model.exists({ listingId: dto.listingId, buyerId, status: 'pending' })) {
      throw new ConflictException('You already have a pending offer on this listing.');
    }

    // Rule 5: the stake. If saving fails afterwards, the credit goes back.
    await this.balance('spend', buyerId, 'Offer stake: ' + listing.title);
    let doc: OfferDocument;
    try {
      doc = await this.model.create({
        listingId: dto.listingId,
        buyerId,
        sellerId: listing.sellerId,
        amountCents: dto.amountCents,
        creditCost: CREDIT_COST,
        // Rule 6: empty text gets a default.
        message: dto.message?.trim() || 'I would like to make an offer on this item.',
        meetupNote: dto.meetupNote?.trim() || listing.location,
        listingTitle: listing.title,
      });
    } catch (error) {
      await this.balance('refund', buyerId, 'Offer could not be saved');
      // Two clicks at the same moment: the index refused the second offer.
      if (isDuplicate(error)) throw new ConflictException('You already have a pending offer on this listing.');
      throw error;
    }

    await this.services.call('Listing', this.url('LISTING'), '/listings/' + dto.listingId + '/offer-placed', 'POST').catch(() => null);
    await this.notify(listing.sellerId, 'New offer on ' + listing.title, 'A member offered ' + dollars(dto.amountCents) + '.', '/offers?tab=received');
    return toOffer(doc);
  }

  async sent(userId: string) {
    return (await this.model.find({ buyerId: userId }).sort({ createdAt: -1, _id: -1 }).exec()).map(toOffer);
  }

  async received(userId: string) {
    return (await this.model.find({ sellerId: userId }).sort({ createdAt: -1, _id: -1 }).exec()).map(toOffer);
  }

  // Backend to backend (Administration statistics): every offer.
  async all() {
    return (await this.model.find().sort({ createdAt: -1 }).exec()).map(toOffer);
  }

  async accept(id: string, userId: string) {
    const offer = await this.find(id);
    if (offer.sellerId !== userId) throw new ForbiddenException('Only the seller can respond to this offer.');
    if (offer.status !== 'pending') throw new ConflictException('This offer is no longer pending.');
    if (await this.model.exists({ listingId: offer.listingId, status: 'accepted' })) {
      throw new ConflictException('You already accepted another offer on this listing.');
    }

    // Move pending -> accepted in one step, so two clicks cannot both win.
    let accepted: OfferDocument | null;
    try {
      accepted = await this.model.findOneAndUpdate({ _id: id, status: 'pending' }, { status: 'accepted' }, { returnDocument: 'after' }).exec();
    } catch (error) {
      if (isDuplicate(error)) throw new ConflictException('You already accepted another offer on this listing.');
      throw error;
    }
    if (!accepted) throw new ConflictException('This offer is no longer pending.');

    // Rule 8: the Deal service creates the deal. If it fails, the offer goes back to pending.
    try {
      const deal = await this.services.call('Deal', this.url('DEAL'), '/deals/internal', 'POST', {
        offerId: id,
        listingId: offer.listingId,
        buyerId: offer.buyerId,
        sellerId: offer.sellerId,
        amountCents: offer.amountCents,
        listingTitle: offer.listingTitle,
      });
      if (deal.status >= 400) throw new HttpException({ statusCode: 502, message: 'The Deal service could not create the deal.' }, 502);
    } catch (error) {
      await this.model.updateOne({ _id: id, status: 'accepted' }, { status: 'pending' }).exec();
      throw error;
    }

    // The conversation and the notification are helpful but must not undo the accept.
    this.services
      .call('Chatting', this.url('CHATTING'), '/conversations/internal', 'POST', {
        offerId: id, listingId: offer.listingId, buyerId: offer.buyerId, sellerId: offer.sellerId,
      })
      .catch(() => this.logger.warn('Could not open the conversation.'));
    await this.notify(
      offer.buyerId,
      'Offer accepted on ' + offer.listingTitle,
      'Your offer of ' + dollars(offer.amountCents) + ' was accepted. Your conversation is open.',
      '/chatting?offerId=' + id + '&listingId=' + offer.listingId,
    );
    return toOffer(accepted);
  }

  reject(id: string, userId: string) {
    return this.close(id, userId, 'seller', 'rejected');
  }

  withdraw(id: string, userId: string) {
    return this.close(id, userId, 'buyer', 'withdrawn');
  }

  // Decline (seller) and withdraw (buyer): only while pending, and both refund the credit.
  private async close(id: string, userId: string, who: 'seller' | 'buyer', status: 'rejected' | 'withdrawn') {
    const offer = await this.find(id);
    const owner = who === 'seller' ? offer.sellerId : offer.buyerId;
    if (owner !== userId) {
      throw new ForbiddenException(who === 'seller' ? 'Only the seller can respond to this offer.' : 'Only the buyer can withdraw this offer.');
    }
    const changed = await this.model.findOneAndUpdate({ _id: id, status: 'pending' }, { status }, { returnDocument: 'after' }).exec();
    if (!changed) throw new ConflictException('This offer is no longer pending.');

    await this.balance('refund', offer.buyerId, 'Stake returned: ' + offer.listingTitle);
    if (status === 'rejected') {
      await this.notify(offer.buyerId, 'Offer declined on ' + offer.listingTitle, 'Your credit was returned.', '/balance');
    }
    return toOffer(changed);
  }

  // Called by the signed webhook when the Deal service reports a completed deal (rule 9).
  async markCompleted(id: string) {
    // Only an accepted offer can become completed. A repeated webhook gives the same answer.
    const doc = isValidObjectId(id)
      ? await this.model.findOneAndUpdate({ _id: id, status: { $in: ['accepted', 'completed'] } }, { status: 'completed' }, { returnDocument: 'after' }).exec()
      : null;
    if (!doc) {
      await this.find(id);
      throw new ConflictException('Only an accepted offer can be completed.');
    }

    // The item is sold, so every other pending offer on it can never be accepted. Close them and
    // give the credits back, so nobody's credit stays stuck on a sold item.
    const others = await this.model.find({ listingId: doc.listingId, status: 'pending' }).exec();
    for (const other of others) {
      const closed = await this.model.findOneAndUpdate({ _id: other.id, status: 'pending' }, { status: 'rejected' }).exec();
      if (!closed) continue;
      await this.balance('refund', other.buyerId, 'Item sold, stake returned: ' + other.listingTitle).catch(() => this.logger.warn('Refund failed for offer ' + other.id));
      await this.notify(other.buyerId, 'Item sold: ' + other.listingTitle, 'Another buyer completed this deal. Your credit was returned.', '/balance');
    }
    return toOffer(doc);
  }
}
