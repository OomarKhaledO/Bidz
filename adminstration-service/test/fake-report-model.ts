// A tiny fake of the Mongoose Report model, kept in memory.
// It lets the tests run without MongoDB. It only has the methods ReportsService uses.
export class FakeReportModel {
  reports: any[] = [];
  nextNumber = 1;

  // Makes a 24-character id like MongoDB does.
  makeId(): string {
    const text = String(this.nextNumber);
    this.nextNumber = this.nextNumber + 1;
    return text.padStart(24, '0');
  }

  async create(data: any) {
    const report = {
      _id: this.makeId(),
      listingId: data.listingId,
      reporterId: data.reporterId,
      reason: data.reason,
      status: 'open',
      createdAt: new Date(Date.now() + this.reports.length * 1000).toISOString(),
      save: async () => {},
    };
    this.reports.push(report);
    return report;
  }

  findOne(filter: any) {
    let found: any = null;
    for (const report of this.reports) {
      if (
        report.listingId === filter.listingId &&
        report.reporterId === filter.reporterId &&
        report.status === filter.status
      ) {
        found = report;
      }
    }
    return { exec: async () => found };
  }

  find(filter: any) {
    const matching: any[] = [];
    for (const report of this.reports) {
      if (report.status === filter.status) {
        matching.push(report);
      }
    }
    // The newest first, like sort({ createdAt: -1 }).
    matching.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    return { sort: () => ({ exec: async () => matching }) };
  }

  findById(id: string) {
    let found: any = null;
    for (const report of this.reports) {
      if (report._id === id) {
        found = report;
      }
    }
    return { exec: async () => found };
  }

  // Changes the status of every report that matches the filter.
  updateMany(filter: any, change: any) {
    for (const report of this.reports) {
      if (report.listingId === filter.listingId && report.status === filter.status) {
        report.status = change.status;
      }
    }
    return { exec: async () => ({}) };
  }

  // Counts the reports that match the filter.
  countDocuments(filter: any) {
    let count = 0;
    for (const report of this.reports) {
      if (report.status === filter.status) {
        count = count + 1;
      }
    }
    return { exec: async () => count };
  }
}
