import { HttpException, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { LedgerEntry, Wallet } from './balance.schema';

type EntryType = 'grant' | 'spend' | 'refund' | 'earn';

@Injectable()
export class BalanceService {
  constructor(
    @InjectModel(Wallet.name) private readonly wallets: Model<Wallet>,
    @InjectModel(LedgerEntry.name) private readonly ledger: Model<LedgerEntry>,
  ) {}

  async get(userId: string) {
    const wallet = await this.wallets.findOne({ userId }).exec();
    return { credits: wallet?.credits ?? 0 };
  }

  async history(userId: string) {
    const rows = await this.ledger.find({ userId }).sort({ createdAt: -1, _id: -1 }).exec();
    return rows.map((r: any) => ({ id: r.id as string, type: r.type, delta: r.delta, label: r.label, createdAt: r.createdAt }));
  }

  // Adds credits (grant, refund, earn) or takes them away (spend). Credits never go below 0:
  // the "credits >= amount" condition and the change happen in one database step.
  async change(userId: string, type: EntryType, amount: number, label: string) {
    const delta = type === 'spend' ? -amount : amount;
    let wallet;
    if (type === 'spend') {
      wallet = await this.wallets.findOneAndUpdate({ userId, credits: { $gte: amount } }, { $inc: { credits: delta } }, { new: true }).exec();
      if (!wallet) {
        throw new HttpException({ statusCode: 402, message: 'You do not have enough credits. Add balance first.' }, 402);
      }
    } else {
      wallet = await this.wallets.findOneAndUpdate({ userId }, { $inc: { credits: delta } }, { new: true, upsert: true }).exec();
    }
    await this.ledger.create({ userId, type, delta, label });
    return { credits: wallet.credits };
  }
}
