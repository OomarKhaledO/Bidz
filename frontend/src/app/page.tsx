"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowUpRight } from "lucide-react";
import { listings, offers } from "@/api";
import { CardGridSkeleton, ErrorBox } from "@/components/AsyncState";
import ListingCard from "@/components/ListingCard";
import ListingPhoto from "@/components/ListingPhoto";
import { CATEGORIES } from "@/constants";
import { useAsync } from "@/hooks/useAsync";
import { useOfferFlow } from "@/hooks/useOfferFlow";
import { useUsers } from "@/hooks/useUsers";
import { useApp } from "@/state/AppContext";
import type { Offer } from "@/types";
import { money } from "@/utils/format";

export default function HomePage() {
  const router = useRouter();
  const { currentUser } = useApp();

  const feed = useAsync(() => listings.list({ sort: "featured" }), []);

  // The signed-in user's offers (sent and received), newest first.
  let userId = "";
  if (currentUser) {
    userId = currentUser.id;
  }
  const myOffers = useAsync(async () => {
    if (userId === "") {
      return [] as Offer[];
    }
    const sent = await offers.sent();
    const received = await offers.received();
    const all = [...sent, ...received];
    all.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    return all;
  }, [userId]);

  const { openOffer, offerModal } = useOfferFlow(feed.reload);

  const items = feed.data ? feed.data.items : [];
  const { userById } = useUsers(items.map((item) => item.sellerId));

  function titleOf(listingId: string): string {
    const found = items.find((item) => item.id === listingId);
    if (found) {
      return found.title;
    }
    return "Listing";
  }

  function openCategory(category: string) {
    if (category === "All") {
      router.push("/browse");
    } else {
      router.push("/browse?category=" + encodeURIComponent(category));
    }
  }

  if (feed.error && !feed.data) {
    return <ErrorBox error={feed.error} onRetry={feed.reload} />;
  }
  if (!feed.data) {
    return <CardGridSkeleton />;
  }

  const lead = items[0];
  const rest = items.slice(1);
  const recentOffers = myOffers.data ? myOffers.data.slice(0, 3) : [];

  let categoryColumns = "lg:col-span-12";
  if (currentUser) {
    categoryColumns = "lg:col-span-8";
  }

  return (
    <div className="space-y-12">
      {lead && (
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 pb-10 border-b border-line">
          <div className="lg:col-span-7 flex flex-col justify-between gap-8">
            <div>
              <h1 className="font-display text-4xl sm:text-5xl lg:text-[3.4rem] leading-[1.04] tracking-[-0.02em] mb-5">
                Buy and sell directly with people near you.
              </h1>
              <p className="text-base text-muted max-w-xl leading-relaxed">
                Make an offer, stake a credit to keep things serious, agree on a local handoff in a conversation, and build your reputation through completed deals.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <Link href="/browse" className="px-5 py-2.5 bg-clay text-ivory text-sm font-medium hover:bg-ink transition-colors">
                Browse Listings
              </Link>
              <Link href={"/listings/" + lead.id} className="px-4 py-2.5 border border-ink text-sm font-medium hover:bg-ink hover:text-ivory transition-colors">
                View featured listing
              </Link>
            </div>
          </div>

          <div className="lg:col-span-5">
            <Link href={"/listings/" + lead.id} className="group block border border-line bg-paper">
              <ListingPhoto src={lead.images[0]} alt={lead.title} />
              <div className="p-4 flex items-start justify-between gap-4 border-t border-line">
                <div>
                  <p className="text-[11px] uppercase tracking-[0.12em] text-emerald font-medium">Featured · {lead.location}</p>
                  <h2 className="font-display text-lg leading-snug mt-1 group-hover:text-clay transition-colors">{lead.title}</h2>
                </div>
                <div className="text-right shrink-0 tabular-nums">
                  <span className="text-lg font-semibold">{money(lead.price)}</span>
                  <p className="text-[11px] text-muted">{lead.offerCount} offers</p>
                </div>
              </div>
            </Link>
          </div>
        </section>
      )}

      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className={categoryColumns + " flex flex-wrap gap-2"}>
          {CATEGORIES.map((category) => (
            <button
              key={category}
              onClick={() => openCategory(category)}
              className="px-3 py-1.5 text-xs border bg-paper border-line hover:border-clay transition-colors"
            >
              {category}
            </button>
          ))}
        </div>

        {currentUser && (
          <div className="lg:col-span-4 border border-line bg-paper p-3">
            <div className="flex items-center justify-between text-[11px] uppercase tracking-[0.12em] text-muted mb-2">
              <span>Your recent offers</span>
              <Link href="/offers" className="text-emerald font-semibold hover:underline">View all</Link>
            </div>
            <div className="space-y-1.5 text-xs tabular-nums">
              {recentOffers.map((offer) => (
                <div key={offer.id} className="flex items-center justify-between gap-2">
                  <span className="truncate">{titleOf(offer.listingId)}</span>
                  <span className="shrink-0 font-medium text-clay">{money(offer.amount)} · {offer.status}</span>
                </div>
              ))}
              {myOffers.data && myOffers.data.length === 0 && <p className="text-muted">No offers yet.</p>}
            </div>
          </div>
        )}
      </section>

      <section>
        <div className="flex items-baseline justify-between border-b border-ink pb-2 mb-6">
          <h2 className="font-display text-2xl">Featured listings</h2>
          <Link href="/browse" className="text-xs uppercase tracking-[0.12em] text-clay hover:underline inline-flex items-center gap-1">
            View all {items.length} listings <ArrowUpRight className="w-3.5 h-3.5" />
          </Link>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {rest.map((item, index) => (
            <ListingCard key={item.id} item={item} seller={userById(item.sellerId)} tall={index === 0} onOffer={openOffer} />
          ))}
        </div>
      </section>

      {offerModal}
    </div>
  );
}
