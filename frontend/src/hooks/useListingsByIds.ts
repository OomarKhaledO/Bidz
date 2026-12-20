"use client";

import { listings } from "@/api";
import type { Listing } from "@/types";
import { useAsync } from "./useAsync";

// Offers and deals only carry listing ids, so we load the listings here.
// listingById never returns undefined: a listing we cannot load gives a plain placeholder.
export function useListingsByIds(ids: string[]) {
  const unique: string[] = [];
  for (const id of ids) {
    if (id && !unique.includes(id)) {
      unique.push(id);
    }
  }
  unique.sort();
  const key = unique.join(",");

  const result = useAsync(async () => {
    const found: Listing[] = [];
    if (key === "") {
      return found;
    }
    for (const id of key.split(",")) {
      try {
        const listing = await listings.get(id);
        found.push(listing);
      } catch (error) {
        // A removed listing cannot be loaded. The placeholder below is shown instead.
      }
    }
    return found;
  }, [key]);

  function listingById(id: string): Listing {
    if (result.data) {
      for (const listing of result.data) {
        if (listing.id === id) {
          return listing;
        }
      }
    }
    return {
      id: id,
      title: "Listing unavailable",
      category: "",
      condition: "Good",
      price: 0,
      currency: "USD",
      location: "",
      sellerId: "",
      featured: false,
      offerCount: 0,
      images: [],
      summary: "",
      specs: { History: "", Included: "", Meetup: "" },
      qa: [],
      status: "removed",
      createdAt: "",
    };
  }

  return { listingById: listingById };
}
