import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { isValidObjectId, Model } from 'mongoose';
import { CreateNotificationDto } from './dto/create-notification.dto';
import { Notification, NotificationDocument } from './notification.schema';

function toNotification(doc: NotificationDocument) {
  return {
    id: doc.id as string,
    userId: doc.userId,
    title: doc.title,
    detail: doc.detail,
    createdAt: (doc as any).createdAt,
    read: doc.read,
    link: doc.link,
  };
}

@Injectable()
export class NotificationsService {
  // Long polling: requests waiting for news, per member. Each one is woken when that member gets a change.
  private readonly waiting = new Map<string, Set<() => void>>();

  constructor(@InjectModel(Notification.name) private readonly model: Model<Notification>) {}

  async list(userId: string) {
    return (await this.model.find({ userId }).sort({ createdAt: -1, _id: -1 }).exec()).map(toNotification);
  }

  unreadCount(userId: string) {
    return this.model.countDocuments({ userId, read: false }).exec();
  }

  async create(dto: CreateNotificationDto) {
    const doc = await this.model.create({ userId: dto.userId, title: dto.title, detail: dto.detail ?? '', link: dto.link ?? '/' });
    this.wake(dto.userId);
    return toNotification(doc);
  }

  async markRead(userId: string, id: string) {
    // Only the owner's notification is changed, so one member cannot touch another's.
    const result = isValidObjectId(id) ? await this.model.updateOne({ _id: id, userId }, { read: true }).exec() : null;
    if (!result || result.matchedCount === 0) throw new NotFoundException('Notification not found.');
    this.wake(userId);
  }

  async markAllRead(userId: string) {
    await this.model.updateMany({ userId, read: false }, { read: true }).exec();
    this.wake(userId);
  }

  // Long polling. If the unread number already differs from what the client knows, answer at once.
  // Otherwise hold the request open until something changes, or until the time is up.
  async waitForChange(userId: string, known: number, seconds = 25): Promise<{ count: number }> {
    const current = await this.unreadCount(userId);
    if (current !== known) return { count: current };

    await new Promise<void>((resolve) => {
      const set = this.waiting.get(userId) ?? new Set();
      const done = () => {
        clearTimeout(timer);
        set.delete(done);
        resolve();
      };
      const timer = setTimeout(done, seconds * 1000);
      set.add(done);
      this.waiting.set(userId, set);
    });
    return { count: await this.unreadCount(userId) };
  }

  private wake(userId: string) {
    for (const done of [...(this.waiting.get(userId) ?? [])]) done();
  }
}
