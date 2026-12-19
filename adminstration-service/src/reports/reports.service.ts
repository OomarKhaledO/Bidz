import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { isValidObjectId, Model } from 'mongoose';
import { ListingsClient } from '../clients/listings.client';
import { Report } from './report.schema';

@Injectable()
export class ReportsService {
  constructor(
    @InjectModel(Report.name) private readonly reportModel: Model<Report>,
    private readonly listingsClient: ListingsClient,
  ) {}

  // Any signed-in member can report a listing.
  async createReport(listingId: string, reason: string, reporterId: string, token: string) {
    // The listing must exist.
    const listing = await this.listingsClient.getListing(listingId, token);
    if (!listing) {
      throw new NotFoundException('Listing not found.');
    }

    // The same member cannot have two open reports on the same listing.
    const alreadyOpen = await this.reportModel
      .findOne({ listingId: listingId, reporterId: reporterId, status: 'open' })
      .exec();
    if (alreadyOpen) {
      throw new ConflictException('You already reported this listing.');
    }

    return this.reportModel.create({
      listingId: listingId,
      reporterId: reporterId,
      reason: reason,
    });
  }

  // The admin sees only the open reports, newest first.
  async getOpenReports() {
    return this.reportModel.find({ status: 'open' }).sort({ createdAt: -1 }).exec();
  }

  // The admin decides the report needs no action.
  async dismissReport(id: string) {
    if (!isValidObjectId(id)) {
      throw new NotFoundException('Report not found.');
    }

    const report = await this.reportModel.findById(id).exec();
    if (!report) {
      throw new NotFoundException('Report not found.');
    }
    if (report.status !== 'open') {
      throw new ConflictException('This report is already closed.');
    }

    report.status = 'dismissed';
    await report.save();
    return report;
  }

  // The admin removed the listing, so every open report about it is now actioned.
  async closeReportsForListing(listingId: string): Promise<void> {
    await this.reportModel
      .updateMany({ listingId: listingId, status: 'open' }, { status: 'actioned' })
      .exec();
  }

  // How many reports are still open. Used by the statistics.
  async countOpenReports(): Promise<number> {
    return this.reportModel.countDocuments({ status: 'open' }).exec();
  }
}
