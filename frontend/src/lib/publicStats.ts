import { URLS } from "@/config";
import type { PublicStats } from "@/types";

// Used by the server pages (ISR and SSR). It runs on the Next.js server, not in the browser.
//
// keepSeconds = 60   ISR: Next keeps the answer for 60 seconds, then asks again.
// keepSeconds = null SSR: Next asks the service on every request.
//
// When the Administration service is down, this gives null and the page shows a
// friendly text. A page must never crash only because the service is offline.
export async function loadPublicStats(keepSeconds: number | null): Promise<PublicStats | null> {
  const baseUrl = URLS.admin;
  if (!baseUrl) {
    return null;
  }

  // Do not wait longer than 4 seconds for the service.
  const options: RequestInit = { signal: AbortSignal.timeout(4000) };
  if (keepSeconds === null) {
    options.cache = "no-store";
  } else {
    options.next = { revalidate: keepSeconds };
  }

  try {
    const response = await fetch(baseUrl + "/public/stats", options);
    if (!response.ok) {
      return null;
    }
    const data = await response.json();
    if (typeof data.members !== "number") {
      return null;
    }
    return data as PublicStats;
  } catch (error) {
    return null;
  }
}
