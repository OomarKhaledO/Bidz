import type { Metadata } from "next";
import Link from "next/link";
import ListingPhoto from "@/components/ListingPhoto";
import { loadActiveListings } from "@/lib/publicMarket";
import { clockTime, money } from "@/utils/format";

export const metadata: Metadata = {
  title: "Featured finds — Bidz",
};

// ISR (Incremental Static Regeneration).
// Next builds this page once and serves it as a ready file. After 60 seconds, the next
// visitor still gets the old file, and Next builds a new one in the background.
// Why ISR: every visitor sees the same featured list and it does not need to be exact to the
// second, so one build per minute is enough and the Listing service is not asked for every visit.
export const revalidate = 60;

export default async function FeaturedPage() {
  const items = await loadActiveListings(60);
  const madeAt = clockTime(new Date());

  return (
    <div className="space-y-6">
      <div className="border-b border-line pb-4">
        <h1 className="font-display text-3xl">Featured finds</h1>
        <p className="text-sm text-muted mt-1">
          The newest and most promoted listings. <Link href="/categories" className="underline">Browse by category</Link>
        </p>
      </div>

      {items === null && <p className="text-sm text-muted">The Listing service is not reachable right now. Try again in a minute.</p>}
      {items !== null && items.length === 0 && <p className="text-sm text-muted">No active listings yet.</p>}

      {items !== null && items.length > 0 && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => (
            <article key={item.id} className="border border-line bg-paper">
              <Link href={"/listings/" + item.id} className="block">
                <ListingPhoto src={item.images[0]} alt={item.title} ratio="aspect-[4/3]" />
              </Link>
              <div className="p-4 space-y-1">
                <p className="text-[11px] text-muted">{item.category} · {item.condition}</p>
                <Link href={"/listings/" + item.id} className="block font-display text-lg hover:text-clay">{item.title}</Link>
                <p className="text-base font-semibold tabular-nums">{money(item.price)}</p>
                <Link href={"/members/" + item.sellerId} className="text-xs text-muted underline">View seller</Link>
              </div>
            </article>
          ))}
        </div>
      )}

      <p className="text-[11px] text-muted">This page was made at {madeAt}. The list is renewed at most once a minute.</p>
    </div>
  );
}
