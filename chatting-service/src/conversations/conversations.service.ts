import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ListingClient } from '../listings/listing-client';
import { Conversation } from './conversation.entity';
import type {
  PageQuery,
  SendMessageDto,
  StartConversationDto,
} from './conversations.dto';
import { Message } from './message.entity';

@Injectable()
export class ConversationsService {
  constructor(
    @InjectRepository(Conversation)
    private readonly conversations: Repository<Conversation>,
    @InjectRepository(Message)
    private readonly messages: Repository<Message>,
    private readonly listingClient: ListingClient,
  ) {}

  /** Returns the buyer's conversation about a listing, creating it if needed. */
  async start(
    buyerId: string,
    { listingId }: StartConversationDto,
  ): Promise<Conversation> {
    const existing = await this.conversations.findOneBy({ listingId, buyerId });
    if (existing) {
      return existing;
    }
    const { sellerId } = await this.listingClient.findOne(listingId);
    if (sellerId === buyerId) {
      throw new ForbiddenException(
        'You cannot start a conversation about your own listing',
      );
    }
    // If two requests race, the second insert does nothing and both read one row.
    await this.conversations
      .createQueryBuilder()
      .insert()
      .values({ listingId, buyerId, sellerId, lastActivityAt: new Date() })
      .orIgnore()
      .execute();
    return this.conversations.findOneByOrFail({ listingId, buyerId });
  }

  async findMine(userId: string, { page, limit }: PageQuery) {
    const [items, total] = await this.conversations.findAndCount({
      where: [{ buyerId: userId }, { sellerId: userId }],
      order: { lastActivityAt: 'DESC', id: 'ASC' },
      skip: (page - 1) * limit,
      take: limit,
    });
    return { items, total, page, limit };
  }

  /** Newest messages first. */
  async findMessages(
    conversationId: string,
    userId: string,
    { page, limit }: PageQuery,
  ) {
    await this.requireMember(conversationId, userId);
    const [items, total] = await this.messages.findAndCount({
      where: { conversationId },
      order: { id: 'DESC' },
      skip: (page - 1) * limit,
      take: limit,
    });
    return { items, total, page, limit };
  }

  async send(
    conversationId: string,
    senderId: string,
    { text }: SendMessageDto,
  ): Promise<Message> {
    await this.requireMember(conversationId, senderId);
    const message = await this.messages.save(
      this.messages.create({ conversationId, senderId, text }),
    );
    await this.conversations.update(conversationId, {
      lastActivityAt: new Date(),
    });
    return message;
  }

  private async requireMember(id: string, userId: string): Promise<void> {
    const isMember = await this.conversations.existsBy([
      { id, buyerId: userId },
      { id, sellerId: userId },
    ]);
    if (!isMember) {
      throw new NotFoundException('Conversation not found');
    }
  }
}
