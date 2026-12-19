"use client";

import { useState } from "react";
import Link from "next/link";
import { ChevronLeft, MapPin, Star } from "lucide-react";
import { ApiError, listings } from "@/api";
import { BlockSkeleton, ErrorBox } from "@/components/AsyncState";
import ListingPhoto from "@/components/ListingPhoto";
import ListingQuestions from "@/components/ListingQuestions";
import ReportListing from "@/components/ReportListing";
import { OFFER_STAKE } from "@/constants";
import { useAsync } from "@/hooks/useAsync";
import { useOfferFlow } from "@/hooks/useOfferFlow";
import { useUsers } from "@/hooks/useUsers";
import { useApp } from "@/state/AppContext";
import { money } from "@/utils/format";

// Listing service and Market: View Listing Details.
export default function ListingDetailPage({ params }: { params: { id: string } }) {
  const id = params.id;
  const { currentUser } = useApp();

  const listing = useAsync(() => listings.get(id), [id]);
  const item = listing.data;

  const { openOffer, offerModal } = useOfferFlow(listing.reload);

  let sellerId = "";
  if (item) {
    sellerId = item.sellerId;
  }
  const { userById } = useUsers([sellerId]);

  const [photoIndex, setPhotoIndex] = useState(0);

  if (listing.error && !item) {
    let canRetry = true;
    if (listing.error instanceof ApiError && listing.error.status === 404) {
      canRetry = false;
    }
    return (
      <div className="space-y-4">
        <ErrorBox error={listing.error} onRetry={canRetry ? listing.reload : undefined} />
        <Link href="/browse" className="text-xs text-clay hover:underline">Back to Market</Link>
      </div>
    );
  }
  if (!item) {
    return <BlockSkeleton />;
  }

  const seller = userById(item.sellerId);
  const isOwner = currentUser !== null && currentUser.id === item.sellerId;
  const isAdmin = currentUser !== null && currentUser.role === "admin";

  const specs: [string, string][] = [
    ["History", item.specs.History],
    ["Included", item.specs.Included],
    ["Meetup", item.specs.Meetup],
  ];

  return (
    <div className="space-y-6">
      <Link href="/browse" className="inline-flex items-center gap-1 text-xs text-muted hover:text-ink">
        <ChevronLeft className="w-3.5 h-3.5" /> Back to Market
      </Link>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-7 space-y-6">
          <div className="border border-line bg-paper">
            <ListingPhoto src={item.images[photoIndex]} alt={item.title} />
            {item.images.length > 1 && (
              <div className="flex gap-2 p-2 border-t border-line">
                {item.images.map((src, index) => (
                  <button
                    key={src}
                    onClick={() => setPhotoIndex(index)}
                    aria-label={"Photo " + (index + 1)}
                    className={"w-16 border " + (index === photoIndex ? "border-ink" : "border-line opacity-70 hover:opacity-100")}
                  >
                    <ListingPhoto src={src} alt="" ratio="aspect-square" />
                  </button>
                ))}
              </div>
            )}
          </div>

          <section className="border border-line bg-paper p-5 space-y-4">
            <h2 className="font-display text-xl">Details</h2>
            <p className="text-sm leading-relaxed">{item.summary}</p>
            <dl className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-3 border-t border-line text-xs">
              {specs.map(([name, value]) => (
                <div key={name}>
                  <dt className="uppercase tracking-[0.1em] text-muted">{name}</dt>
                  <dd className="mt-1 font-medium">{value}</dd>
                </div>
              ))}
            </dl>
          </section>

          <ListingQuestions item={item} isOwner={isOwner} onChanged={listing.reload} />
        </div>

        <aside className="lg:col-span-5 space-y-5 lg:sticky lg:top-28">
          <div className="border border-line bg-paper p-6 space-y-5">
            <div className="flex items-center justify-between text-xs text-muted">
              <span>{item.category}</span>
              <span className="px-2 py-0.5 border border-line bg-ivory text-ink">{item.condition}</span>
            </div>
            <h1 className="font-display text-3xl leading-tight">{item.title}</h1>

            <div className="flex items-baseline justify-between border-y border-line py-4 tabular-nums">
              <div>
                <span className="text-[11px] uppercase tracking-[0.1em] text-muted block">Asking price</span>
                <span className="text-3xl font-semibold">{money(item.price)}</span>
              </div>
              <div className="text-right text-xs text-muted">
                <span>{item.offerCount} offers so far</span>
                <span className="block text-emerald">Stake: {OFFER_STAKE} credit</span>
              </div>
            </div>

            {isOwner && (
              <p className="text-xs text-muted border border-line bg-ivory p-3">
                This is your listing. <Link href="/listings" className="text-clay hover:underline">Manage it from Listing</Link>; offers appear under Offers.
              </p>
            )}
            {!isOwner && (
              <button onClick={() => openOffer(item)} className="w-full py-3 bg-clay text-ivory text-sm font-medium hover:bg-ink transition-colors">
                Place an offer ({OFFER_STAKE} credit)
              </button>
            )}
          </div>

          <div className="border border-line bg-paper p-5 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-[11px] uppercase tracking-[0.1em] text-muted">Listed by</p>
                <Link href={"/account/" + item.sellerId} className="font-medium text-sm hover:text-clay">{seller.name}</Link>
                <p className="text-xs text-muted flex items-center gap-1 mt-0.5">
                  <MapPin className="w-3 h-3" /> {seller.location}
                </p>
              </div>
              <div className="text-right tabular-nums">
                <span className="inline-flex items-center gap-1 text-sm font-semibold">
                  <Star className="w-3.5 h-3.5 text-amber fill-amber" /> {seller.rating}
                </span>
                <p className="text-[11px] text-muted">{seller.reviewCount} ratings</p>
              </div>
            </div>
            <p className="text-xs text-muted leading-relaxed">{seller.bio}</p>
          </div>

          {!isOwner && !isAdmin && <ReportListing listingId={item.id} />}
        </aside>
      </div>

      {offerModal}
    </div>
  );
}
