import { MOCKS } from "@/config";
import { ApiError, fromCents, request, toCents } from "@/lib/http";
import { db, delay, listingOf, me, uid, userOf } from "@/mocks/db";
import type { Listing, ListingChanges, ListingFilters, ListingList, NewListing } from "@/types";

type ListingsApi = {
  list: (filters: ListingFilters) => Promise<ListingList>;
  get: (id: string) => Promise<Listing>;
  mine: () => Promise<Listing[]>;
  create: (input: NewListing) => Promise<Listing>;
  update: (id: string, changes: ListingChanges) => Promise<Listing>;
  remove: (id: string) => Promise<void>;
  askQuestion: (id: string, question: string) => Promise<Listing>;
  answerQuestion: (id: string, questionId: string, answer: string) => Promise<Listing>;
};

// Finds a listing or stops with "not found".
function findListing(id: string): Listing {
  const listing = listingOf(id);
  if (!listing) {
    throw new ApiError("Listing not found.", 404);
  }
  return listing;
}

// Only the seller may change a listing.
function findOwnListing(id: string): Listing {
  const listing = findListing(id);
  if (listing.sellerId !== me()) {
    throw new ApiError("You can only manage your own listings.", 403);
  }
  return listing;
}

const mockListings: ListingsApi = {
  async list(filters) {
    await delay();

    const search = (filters.q || "").trim().toLowerCase();
    const items: Listing[] = [];

    for (const listing of db.listings) {
      if (listing.status !== "active") {
        continue;
      }
      if (filters.category && filters.category !== "All" && listing.category !== filters.category) {
        continue;
      }
      if (filters.condition && filters.condition !== "All" && listing.condition !== filters.condition) {
        continue;
      }
      if (filters.location && filters.location !== "All" && !listing.location.includes(filters.location)) {
        continue;
      }
      if (filters.maxPrice && listing.price > filters.maxPrice) {
        continue;
      }
      if (search !== "") {
        const text = (listing.title + " " + listing.summary + " " + listing.category).toLowerCase();
        if (!text.includes(search)) {
          continue;
        }
      }
      items.push(listing);
    }

    const sort = filters.sort || "featured";
    if (sort === "price-asc") {
      items.sort((a, b) => a.price - b.price);
    } else if (sort === "price-desc") {
      items.sort((a, b) => b.price - a.price);
    } else if (sort === "offers") {
      items.sort((a, b) => b.offerCount - a.offerCount);
    } else {
      items.sort((a, b) => Number(b.featured) - Number(a.featured));
    }

    return { items: items, total: items.length };
  },

  async get(id) {
    await delay();
    const listing = findListing(id);
    const user = userOf(me());
    const isAdmin = user !== undefined && user.role === "admin";
    // A removed listing is hidden from everyone except the admin.
    if (listing.status === "removed" && !isAdmin) {
      throw new ApiError("Listing not found.", 404);
    }
    return listing;
  },

  async mine() {
    await delay();
    return db.listings.filter((l) => l.sellerId === me() && l.status !== "removed");
  },

  async create(input) {
    await delay();
    const seller = userOf(me());
    if (!seller) {
      throw new ApiError("Sign in to create a listing.", 401);
    }

    let history = input.history.trim();
    if (history === "") {
      history = "Member-verified personal collection";
    }

    const listing: Listing = {
      id: uid("l"),
      title: input.title,
      category: input.category,
      condition: input.condition,
      price: Number(input.price),
      currency: "USD",
      location: input.location,
      sellerId: seller.id,
      featured: false,
      offerCount: 0,
      images: input.images,
      summary: input.summary,
      specs: { History: history, Included: "As photographed", Meetup: input.location },
      qa: [],
      status: "active",
      createdAt: new Date().toISOString(),
    };
    db.listings.unshift(listing);
    return listing;
  },

  async update(id, changes) {
    await delay();
    const listing = findOwnListing(id);

    if (changes.title !== undefined) {
      listing.title = changes.title;
    }
    if (changes.price !== undefined) {
      listing.price = Number(changes.price);
    }
    if (changes.summary !== undefined) {
      listing.summary = changes.summary;
    }
    if (changes.condition !== undefined) {
      listing.condition = changes.condition;
    }
    if (changes.category !== undefined) {
      listing.category = changes.category;
    }
    if (changes.location !== undefined) {
      listing.location = changes.location;
    }
    if (changes.status !== undefined) {
      listing.status = changes.status;
    }
    return listing;
  },

  async remove(id) {
    await delay();
    const listing = findOwnListing(id);
    listing.status = "removed";
  },

  async askQuestion(id, question) {
    await delay();
    const listing = findListing(id);
    const asker = userOf(me());
    if (!asker) {
      throw new ApiError("Sign in to ask a question.", 401);
    }
    listing.qa.push({ id: uid("q"), author: asker.name, question: question, answer: null });
    return listing;
  },

  async answerQuestion(id, questionId, answer) {
    await delay();
    const listing = findOwnListing(id);
    const question = listing.qa.find((q) => q.id === questionId);
    if (!question) {
      throw new ApiError("Question not found.", 404);
    }
    question.answer = answer;
    return listing;
  },
};

// ---- Real service ----

// Fills in anything the service did not send and turns cents into dollars.
export function listingFromApi(data: any): Listing {
  data.price = fromCents(data.priceCents);
  if (!data.images) {
    data.images = [];
  }
  if (!data.specs) {
    data.specs = { History: "", Included: "", Meetup: "" };
  }
  if (!data.qa) {
    data.qa = [];
  }
  if (!data.offerCount) {
    data.offerCount = 0;
  }
  return data as Listing;
}

// The service may answer with a plain list or with { items: [...] }.
export function listingsFromApi(data: any): Listing[] {
  let rows = data;
  if (data && data.items) {
    rows = data.items;
  }
  const result: Listing[] = [];
  for (const row of rows) {
    result.push(listingFromApi(row));
  }
  return result;
}

const realListings: ListingsApi = {
  async list(filters) {
    let maxPriceCents = undefined;
    if (filters.maxPrice) {
      maxPriceCents = toCents(filters.maxPrice);
    }
    const data: any = await request("listings", "/listings", {
      query: {
        q: filters.q,
        category: filters.category,
        condition: filters.condition,
        location: filters.location,
        maxPriceCents: maxPriceCents,
        sort: filters.sort,
      },
    });
    const items = listingsFromApi(data);
    let total = items.length;
    if (data.total) {
      total = data.total;
    }
    return { items: items, total: total };
  },

  async get(id) {
    const data = await request("listings", "/listings/" + id);
    return listingFromApi(data);
  },

  async mine() {
    const data = await request("listings", "/listings/mine");
    return listingsFromApi(data);
  },

  async create(input) {
    const body = {
      title: input.title,
      category: input.category,
      condition: input.condition,
      priceCents: toCents(input.price),
      location: input.location,
      summary: input.summary,
      history: input.history,
      images: input.images,
    };
    const data = await request("listings", "/listings", { method: "POST", body: body });
    return listingFromApi(data);
  },

  async update(id, changes) {
    const body: any = { ...changes };
    if (changes.price !== undefined) {
      body.priceCents = toCents(changes.price);
      delete body.price;
    }
    const data = await request("listings", "/listings/" + id, { method: "PATCH", body: body });
    return listingFromApi(data);
  },

  async remove(id) {
    await request("listings", "/listings/" + id, { method: "DELETE" });
  },

  async askQuestion(id, question) {
    const data = await request("listings", "/listings/" + id + "/questions", { method: "POST", body: { question: question } });
    return listingFromApi(data);
  },

  async answerQuestion(id, questionId, answer) {
    const data = await request("listings", "/listings/" + id + "/questions/" + questionId, { method: "PATCH", body: { answer: answer } });
    return listingFromApi(data);
  },
};

export const listings: ListingsApi = MOCKS.listings ? mockListings : realListings;
