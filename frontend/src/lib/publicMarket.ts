import { URLS } from "@/config";
import { listingsFromApi } from "@/api/listings";
import { normalize } from "@/lib/http";
import type { Listing, User } from "@/types";

// Used by the server pages (ISR and SSR). It runs on the Next.js server, not in the browser,
// so it cannot use the sign-in token. It calls the public endpoints of the Listing and Account services.
//
// keepSeconds = 60   ISR: Next keeps the answer for 60 seconds, then asks again.
// keepSeconds = null SSR: Next asks the service on every request.
//
// When a service is down this gives null, so the page can show a friendly text instead of crashing.
async function getJson(baseUrl: string | undefined, path: string, keepSeconds: number | null): Promise<any | null> {
  if (!baseUrl) {
    return null;
  }

  const options: RequestInit = { signal: AbortSignal.timeout(4000) };
  if (keepSeconds === null) {
    options.cache = "no-store";
  } else {
    options.next = { revalidate: keepSeconds };
  }

  try {
    const response = await fetch(baseUrl + path, options);
    if (!response.ok) {
      return null;
    }
    return normalize(await response.json());
  } catch (error) {
    return null;
  }
}

export async function loadActiveListings(keepSeconds: number | null, sellerId?: string): Promise<Listing[] | null> {
  let path = "/listings/public/active";
  if (sellerId) {
    path += "?sellerId=" + encodeURIComponent(sellerId);
  }
  const data = await getJson(URLS.listings, path, keepSeconds);
  if (!Array.isArray(data)) {
    return null;
  }
  return listingsFromApi(data);
}

export async function loadPublicMember(id: string): Promise<User | null> {
  const data = await getJson(URLS.account, "/users/public/" + encodeURIComponent(id), null);
  if (!data || !data.id) {
    return null;
  }
  return data as User;
}
