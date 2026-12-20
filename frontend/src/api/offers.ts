import { MOCKS } from "@/config";
import { OFFER_STAKE } from "@/constants";
import { ApiError, fromCents, request, toCents } from "@/lib/http";
import { addLedger, db, delay, listingOf, me, notify, uid, userOf } from "@/mocks/db";
import type { Deal, NewOffer, Offer } from "@/types";
import { money } from "@/utils/format";
import { chattingLink } from "@/utils/links";

type OffersApi = {
  sent: () => Promise<Offer[]>;
  received: () => Promise<Offer[]>;
  place: (input: NewOffer) => Promise<Offer>;
  accept: (id: string) => Promise<Offer>;
  reject: (id: string) => Promise<Offer>;
  withdraw: (id: string) => Promise<Offer>;
};

function findOffer(id: string): Offer {
  const offer = db.offers.find((o) => o.id === id);
  if (!offer) {
    throw new ApiError("Offer not found.", 404);
  }
  return offer;
}

function shortTitle(title: string, length: number): string {
  return title.slice(0, length);
}

const mockOffers: OffersApi = {
  async sent() {
    await delay();
    const list = db.offers.filter((o) => o.buyerId === me());
    return list.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  },

  async received() {
    await delay();
    const list = db.offers.filter((o) => o.sellerId === me());
    return list.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  },

  async place(input) {
    await delay();
    const buyerId = me();
    const buyer = userOf(buyerId);
    const listing = listingOf(input.listingId);

    if (!buyer) {
      throw new ApiError("Sign in to place an offer.", 401);
    }
    if (!listing || listing.status !== "active") {
      throw new ApiError("This listing is not available.", 404);
    }
    if (listing.sellerId === buyerId) {
      throw new ApiError("You cannot make an offer on your own listing.", 400);
    }
    if (!(Number(input.amount) > 0)) {
      throw new ApiError("Enter a valid offer amount.", 400);
    }

    const alreadyPending = db.offers.some(
      (o) => o.listingId === input.listingId && o.buyerId === buyerId && o.status === "pending"
    );
    if (alreadyPending) {
      throw new ApiError("You already have a pending offer on this listing.", 409);
    }

    const credits = db.balances[buyerId] || 0;
    if (credits < OFFER_STAKE) {
      throw new ApiError("Not enough credits. Add balance to stake an offer.", 402);
    }

    let message = input.message.trim();
    if (message === "") {
      message = "Interested in inspecting and finalizing locally.";
    }
    let meetupNote = input.meetupNote.trim();
    if (meetupNote === "") {
      meetupNote = listing.location;
    }

    const offer: Offer = {
      id: uid("o"),
      listingId: input.listingId,
      buyerId: buyerId,
      sellerId: listing.sellerId,
      amount: Number(input.amount),
      creditCost: OFFER_STAKE,
      message: message,
      meetupNote: meetupNote,
      status: "pending",
      createdAt: new Date().toISOString(),
    };
    db.offers.unshift(offer);
    listing.offerCount = listing.offerCount + 1;

    addLedger(buyerId, "spend", -OFFER_STAKE, "Offer stake · " + shortTitle(listing.title, 26));
    notify(
      listing.sellerId,
      "New offer on " + shortTitle(listing.title, 32),
      buyer.name + " offered " + money(offer.amount) + ".",
      "/offers?tab=received"
    );
    return offer;
  },

  async accept(id) {
    await delay();
    const offer = findOffer(id);
    if (offer.sellerId !== me()) {
      throw new ApiError("Only the seller can accept this offer.", 403);
    }
    if (offer.status !== "pending") {
      throw new ApiError("This offer is no longer pending.", 409);
    }
    const otherAccepted = db.offers.some((o) => o.listingId === offer.listingId && o.status === "accepted");
    if (otherAccepted) {
      throw new ApiError("Another offer on this listing is already accepted.", 409);
    }

    offer.status = "accepted";

    // The Deal service creates a deal when an offer is accepted.
    const deal: Deal = {
      id: uid("d"),
      offerId: offer.id,
      listingId: offer.listingId,
      buyerId: offer.buyerId,
      sellerId: offer.sellerId,
      amount: offer.amount,
      status: "accepted",
      buyerConfirmed: false,
      sellerConfirmed: false,
      buyerRated: false,
      sellerRated: false,
      createdAt: new Date().toISOString(),
    };
    db.deals.unshift(deal);

    const seller = userOf(offer.sellerId);
    let sellerName = "The seller";
    if (seller) {
      sellerName = seller.name;
    }
    notify(
      offer.buyerId,
      "Offer accepted, conversation open",
      sellerName + " accepted " + money(offer.amount) + ". Agree on the handoff in your conversation.",
      chattingLink(offer.id, offer.listingId)
    );
    return offer;
  },

  async reject(id) {
    await delay();
    const offer = findOffer(id);
    if (offer.sellerId !== me()) {
      throw new ApiError("Only the seller can decline this offer.", 403);
    }
    if (offer.status !== "pending") {
      throw new ApiError("This offer is no longer pending.", 409);
    }
    offer.status = "rejected";
    addLedger(offer.buyerId, "refund", offer.creditCost, "Refunded stake (declined)");
    notify(offer.buyerId, "Offer declined", "Your staked credit was refunded.", "/balance");
    return offer;
  },

  async withdraw(id) {
    await delay();
    const offer = findOffer(id);
    if (offer.buyerId !== me()) {
      throw new ApiError("Only the buyer can withdraw this offer.", 403);
    }
    if (offer.status !== "pending") {
      throw new ApiError("This offer is no longer pending.", 409);
    }
    offer.status = "withdrawn";
    addLedger(offer.buyerId, "refund", offer.creditCost, "Refunded stake (withdrawn)");
    return offer;
  },
};

// ---- Real service ----

function offerFromApi(data: any): Offer {
  data.amount = fromCents(data.amountCents);
  if (!data.message) {
    data.message = "";
  }
  if (!data.meetupNote) {
    data.meetupNote = "";
  }
  if (!data.creditCost) {
    data.creditCost = OFFER_STAKE;
  }
  return data as Offer;
}

async function getOfferList(path: string): Promise<Offer[]> {
  let rows: any = await request("offers", path);
  if (rows && rows.items) {
    rows = rows.items;
  }
  const result: Offer[] = [];
  for (const row of rows) {
    result.push(offerFromApi(row));
  }
  return result;
}

async function doAction(id: string, action: string): Promise<Offer> {
  const data = await request("offers", "/offers/" + id + "/" + action, { method: "POST" });
  return offerFromApi(data);
}

const realOffers: OffersApi = {
  sent() {
    return getOfferList("/offers/sent");
  },

  received() {
    return getOfferList("/offers/received");
  },

  async place(input) {
    const body = {
      listingId: input.listingId,
      amountCents: toCents(input.amount),
      message: input.message,
      meetupNote: input.meetupNote,
    };
    const data = await request("offers", "/offers", { method: "POST", body: body });
    return offerFromApi(data);
  },

  accept(id) {
    return doAction(id, "accept");
  },

  reject(id) {
    return doAction(id, "reject");
  },

  withdraw(id) {
    return doAction(id, "withdraw");
  },
};

export const offers: OffersApi = MOCKS.offers ? mockOffers : realOffers;
