import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { isValidObjectId, Model } from 'mongoose';
import { Conversation, ConversationDocument, Message, MessageDocument } from './chat.schema';
import { OpenConversationDto } from './dto/open-conversation.dto';

export function toConversation(doc: ConversationDocument) {
  return {
    id: doc.id as string,
    offerId: doc.offerId,
    listingId: doc.listingId,
    buyerId: doc.buyerId,
    sellerId: doc.sellerId,
    lastMessage: doc.lastMessage,
    updatedAt: doc.updatedAt,
    createdAt: (doc as any).createdAt,
  };
}

export function toMessage(doc: MessageDocument) {
  return {
    id: doc.id as string,
    conversationId: doc.conversationId,
    senderId: doc.senderId,
    text: doc.text,
    createdAt: (doc as any).createdAt,
  };
}

@Injectable()
export class ChatService {
  constructor(
    @InjectModel(Conversation.name) private readonly conversations: Model<Conversation>,
    @InjectModel(Message.name) private readonly messages: Model<Message>,
  ) {}

  // Backend to backend. Calling it twice for the same offer gives the same conversation.
  // An upsert, so two calls at the same moment still make one conversation.
  async open(dto: OpenConversationDto) {
    const doc = await this.conversations
      .findOneAndUpdate({ offerId: dto.offerId }, { $setOnInsert: dto }, { upsert: true, returnDocument: 'after' })
      .exec()
      .catch(async (error: { code?: number }) => {
        if (error?.code !== 11000) throw error;
        return this.conversations.findOne({ offerId: dto.offerId }).exec();
      });
    return toConversation(doc!);
  }

  async mine(userId: string, offerId?: string, listingId?: string) {
    const query: Record<string, unknown> = { $or: [{ buyerId: userId }, { sellerId: userId }] };
    if (offerId) query.offerId = offerId;
    if (listingId) query.listingId = listingId;
    return (await this.conversations.find(query).sort({ updatedAt: -1 }).exec()).map(toConversation);
  }

  // Finds a conversation and checks the person is one of the two sides.
  async forMember(id: string, userId: string) {
    const doc = isValidObjectId(id) ? await this.conversations.findById(id).exec() : null;
    if (!doc) throw new NotFoundException('Conversation not found.');
    if (doc.buyerId !== userId && doc.sellerId !== userId) throw new ForbiddenException('This is not your conversation.');
    return doc;
  }

  async history(id: string, userId: string) {
    await this.forMember(id, userId);
    return (await this.messages.find({ conversationId: id }).sort({ createdAt: 1, _id: 1 }).exec()).map(toMessage);
  }

  // Saves a message. Returns it together with the two members who must receive it live.
  async send(id: string, userId: string, text: string) {
    const conversation = await this.forMember(id, userId);
    const message = await this.messages.create({ conversationId: id, senderId: userId, text: text.trim() });
    conversation.lastMessage = text.trim().slice(0, 80);
    conversation.updatedAt = new Date();
    await conversation.save();
    return { message: toMessage(message), members: [conversation.buyerId, conversation.sellerId] };
  }
}
