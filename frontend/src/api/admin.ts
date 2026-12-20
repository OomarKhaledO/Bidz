import { MOCKS } from "@/config";
import { ApiError, request } from "@/lib/http";
import { db, delay, listingOf, me, notify, uid, userOf } from "@/mocks/db";
import type { AdminStats, Listing, Report, User } from "@/types";
import { listingsFromApi } from "./listings";

type AdminApi = {
  reportListing: (listingId: string, reason: string) => Promise<void>;
  listings: () => Promise<Listing[]>;
  reports: () => Promise<Report[]>;
  dismissReport: (id: string) => Promise<void>;
  removeListing: (id: string) => Promise<void>;
  restoreListing: (id: string) => Promise<void>;
  users: () => Promise<User[]>;
  suspendUser: (id: string) => Promise<void>;
  reinstateUser: (id: string) => Promise<void>;
  stats: () => Promise<AdminStats>;
};

// Only an admin account may use the admin calls. The real service checks the role in the JWT.
function requireAdmin(): void {
  const user = userOf(me());
  if (!user || user.role !== "admin") {
    throw new ApiError("Admins only.", 403);
  }
}

function countListings(status: string): number {
  return db.listings.filter((l) => l.status === status).length;
}

const mockAdmin: AdminApi = {
  // Any signed-in member can report a listing. The report goes to the admin.
  async reportListing(listingId, reason) {
    await delay();
    if (!me()) {
      throw new ApiError("Sign in to report a listing.", 401);
    }
    if (!listingOf(listingId)) {
      throw new ApiError("Listing not found.", 404);
    }
    const alreadyReported = db.reports.some(
      (r) => r.listingId === listingId && r.reporterId === me() && r.status === "open"
    );
    if (alreadyReported) {
      throw new ApiError("You already reported this listing.", 409);
    }
    db.reports.unshift({
      id: uid("rp"),
      listingId: listingId,
      reporterId: me(),
      reason: reason,
      status: "open",
      createdAt: new Date().toISOString(),
    });
  },

  // ---- Manage Listings ----

  async listings() {
    await delay();
    requireAdmin();
    return db.listings;
  },

  async reports() {
    await delay();
    requireAdmin();
    return db.reports.filter((r) => r.status === "open");
  },

  async dismissReport(id) {
    await delay();
    requireAdmin();
    const report = db.reports.find((r) => r.id === id);
    if (report) {
      report.status = "dismissed";
    }
  },

  async removeListing(id) {
    await delay();
    requireAdmin();
    const listing = listingOf(id);
    if (!listing) {
      throw new ApiError("Listing not found.", 404);
    }
    listing.status = "removed";

    // Close the open reports for this listing and tell the seller.
    for (const report of db.reports) {
      if (report.listingId === id && report.status === "open") {
        report.status = "actioned";
      }
    }
    notify(listing.sellerId, "Your listing was removed", 'An admin removed "' + listing.title + '".', "/listings");
  },

  async restoreListing(id) {
    await delay();
    requireAdmin();
    const listing = listingOf(id);
    if (!listing) {
      throw new ApiError("Listing not found.", 404);
    }
    listing.status = "active";
  },

  // ---- Manage User Accounts ----

  async users() {
    await delay();
    requireAdmin();
    return db.users;
  },

  async suspendUser(id) {
    await delay();
    requireAdmin();
    const user = userOf(id);
    if (!user) {
      throw new ApiError("User not found.", 404);
    }
    if (user.role === "admin") {
      throw new ApiError("You cannot suspend an admin.", 400);
    }
    user.status = "suspended";
  },

  async reinstateUser(id) {
    await delay();
    requireAdmin();
    const user = userOf(id);
    if (!user) {
      throw new ApiError("User not found.", 404);
    }
    user.status = "active";
  },

  // ---- View Statistics ----

  async stats() {
    await delay();
    requireAdmin();
    return {
      users: db.users.length,
      suspendedUsers: db.users.filter((u) => u.status === "suspended").length,
      activeListings: countListings("active"),
      soldListings: countListings("sold"),
      removedListings: countListings("removed"),
      offers: db.offers.length,
      pendingOffers: db.offers.filter((o) => o.status === "pending").length,
      deals: db.deals.length,
      completedDeals: db.deals.filter((d) => d.status === "completed").length,
      openReports: db.reports.filter((r) => r.status === "open").length,
    };
  },
};

const realAdmin: AdminApi = {
  async reportListing(listingId, reason) {
    await request("admin", "/reports", { method: "POST", body: { listingId: listingId, reason: reason } });
  },

  async listings() {
    const data = await request("admin", "/admin/listings");
    return listingsFromApi(data);
  },

  reports() {
    return request<Report[]>("admin", "/admin/reports");
  },

  async dismissReport(id) {
    await request("admin", "/admin/reports/" + id + "/dismiss", { method: "POST" });
  },

  async removeListing(id) {
    await request("admin", "/admin/listings/" + id + "/remove", { method: "POST" });
  },

  async restoreListing(id) {
    await request("admin", "/admin/listings/" + id + "/restore", { method: "POST" });
  },

  users() {
    return request<User[]>("admin", "/admin/users");
  },

  async suspendUser(id) {
    await request("admin", "/admin/users/" + id + "/suspend", { method: "POST" });
  },

  async reinstateUser(id) {
    await request("admin", "/admin/users/" + id + "/reinstate", { method: "POST" });
  },

  stats() {
    return request<AdminStats>("admin", "/admin/stats");
  },
};

export const admin: AdminApi = MOCKS.admin ? mockAdmin : realAdmin;
