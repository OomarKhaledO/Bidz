import { MOCKS } from "@/config";
import { DEAL_BONUS } from "@/constants";
import { ApiError, fromCents, request } from "@/lib/http";
import { addLedger, db, delay, listingOf, me, notify, uid, userOf } from "@/mocks/db";
import type { Deal, NewReview, Review } from "@/types";

type DealApi = {
  list: () => Promise<Deal[]>;
  confirm: (dealId: string) => Promise<Deal>;
  review: (input: NewReview) => Promise<Deal>;
  reviewsFor: (userId: string) => Promise<Review[]>;
};

function findDeal(id: string): Deal {
  const deal = db.deals.find((d) => d.id === id);
  if (!deal) {
    throw new ApiError("Deal not found.", 404);
  }
  return deal;
}

const mockDeal: DealApi = {
  async list() {
    await delay();
    const mine = db.deals.filter((d) => d.buyerId === me() || d.sellerId === me());
    return mine.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  },

  async confirm(dealId) {
    await delay();
    const deal = findDeal(dealId);
    const who = me();

    if (who !== deal.buyerId && who !== deal.sellerId) {
      throw new ApiError("You are not part of this deal.", 403);
    }
    if (deal.status === "completed") {
      throw new ApiError("This deal is already completed.", 409);
    }

    if (who === deal.buyerId) {
      deal.buyerConfirmed = true;
    } else {
      deal.sellerConfirmed = true;
    }

    if (deal.buyerConfirmed && deal.sellerConfirmed) {
      // Both sides confirmed: the deal is completed and each side earns the bonus.
      deal.status = "completed";
      deal.completedAt = new Date().toISOString();

      const offer = db.offers.find((o) => o.id === deal.offerId);
      if (offer) {
        offer.status = "completed";
      }

      let title = "deal";
      const listing = listingOf(deal.listingId);
      if (listing) {
        title = listing.title.slice(0, 26);
      }

      const people = [deal.buyerId, deal.sellerId];
      for (const personId of people) {
        addLedger(personId, "earn", DEAL_BONUS, "Completed deal bonus · " + title);
        notify(personId, "Deal completed", "Both sides confirmed. You can now leave a rating.", "/deals");
      }
    } else {
      let otherId = deal.buyerId;
      if (who === deal.buyerId) {
        otherId = deal.sellerId;
      }
      const confirmer = userOf(who);
      let confirmerName = "The other side";
      if (confirmer) {
        confirmerName = confirmer.name;
      }
      notify(otherId, "Deal confirmation received", confirmerName + " confirmed the handoff. Your confirmation completes the deal.", "/deals");
    }
    return deal;
  },

  // A rating is only possible after the deal is completed, so nobody can rate a stranger.
  async review(input) {
    await delay();
    const deal = findDeal(input.dealId);
    const who = me();

    if (who !== deal.buyerId && who !== deal.sellerId) {
      throw new ApiError("You are not part of this deal.", 403);
    }
    if (deal.status !== "completed") {
      throw new ApiError("You can rate only after the deal is completed.", 409);
    }

    const isBuyer = who === deal.buyerId;
    if (isBuyer && deal.buyerRated) {
      throw new ApiError("You already rated this deal.", 409);
    }
    if (!isBuyer && deal.sellerRated) {
      throw new ApiError("You already rated this deal.", 409);
    }
    if (input.rating < 1 || input.rating > 5) {
      throw new ApiError("Pick a rating from 1 to 5.", 400);
    }

    let revieweeId = deal.buyerId;
    if (isBuyer) {
      revieweeId = deal.sellerId;
    }

    let comment = input.comment.trim();
    if (comment === "") {
      comment = "Smooth handoff and clear communication.";
    }
    let listingTitle = "Marketplace item";
    const listing = listingOf(deal.listingId);
    if (listing) {
      listingTitle = listing.title;
    }

    const review: Review = {
      id: uid("r"),
      dealId: deal.id,
      reviewerId: who,
      revieweeId: revieweeId,
      rating: input.rating,
      comment: comment,
      listingTitle: listingTitle,
      createdAt: new Date().toISOString(),
    };
    db.reviews.unshift(review);

    if (isBuyer) {
      deal.buyerRated = true;
    } else {
      deal.sellerRated = true;
    }

    // Update the other person's average rating.
    const reviewee = userOf(revieweeId);
    if (reviewee) {
      const newCount = reviewee.reviewCount + 1;
      const total = reviewee.rating * reviewee.reviewCount + input.rating;
      reviewee.rating = Number((total / newCount).toFixed(2));
      reviewee.reviewCount = newCount;
    }
    return deal;
  },

  async reviewsFor(userId) {
    await delay(60);
    const list = db.reviews.filter((r) => r.revieweeId === userId);
    return list.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  },
};

// ---- Real service ----

function dealFromApi(data: any): Deal {
  data.amount = fromCents(data.amountCents);
  return data as Deal;
}

const realDeal: DealApi = {
  async list() {
    let rows: any = await request("deal", "/deals");
    if (rows && rows.items) {
      rows = rows.items;
    }
    const result: Deal[] = [];
    for (const row of rows) {
      result.push(dealFromApi(row));
    }
    return result;
  },

  async confirm(dealId) {
    const data = await request("deal", "/deals/" + dealId + "/confirm", { method: "POST" });
    return dealFromApi(data);
  },

  async review(input) {
    const body = { rating: input.rating, comment: input.comment };
    const data = await request("deal", "/deals/" + input.dealId + "/reviews", { method: "POST", body: body });
    return dealFromApi(data);
  },

  reviewsFor(userId) {
    return request<Review[]>("deal", "/reviews", { query: { revieweeId: userId } });
  },
};

export const deal: DealApi = MOCKS.deal ? mockDeal : realDeal;
