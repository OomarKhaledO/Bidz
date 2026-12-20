import type { Metadata } from "next";
import Link from "next/link";
import ListingPhoto from "@/components/ListingPhoto";
import { loadActiveListings, loadPublicMember } from "@/lib/publicMarket";
import { clockTime, money } from "@/utils/format";

export const metadata: Metadata = {
  title: "Member profile — Bidz",
};

// SSR (Server-Side Rendering).
// Next builds this page again on the server for every single request. Nothing is kept.
// Why SSR: the profile depends on the id in the address, and the rating and the items for sale
// change all the time, so a stored copy could show a seller's old rating or a sold item.
export const dynamic = "force-dynamic";

export default async function MemberPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const member = await loadPublicMember(id);
  const items = await loadActiveListings(null, id);
  const madeAt = clockTime(new Date());

  if (member === null) {
    return (
      <div className="space-y-2">
        <h1 className="font-display text-3xl">Member not found</h1>
        <p className="text-sm text-muted">This member does not exist, or the Account service is not reachable right now.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="border-b border-line pb-4">
        <h1 className="font-display text-3xl">{member.name}</h1>
        <p className="text-sm text-muted mt-1">
          {member.handle} · {member.location} · member since {member.joined}
        </p>
        <p className="text-sm mt-2">★ {member.rating} ({member.reviewCount} reviews)</p>
        {member.bio && <p className="text-sm mt-2">{member.bio}</p>}
      </div>

      <h2 className="font-display text-xl">Items for sale</h2>
      {items === null && <p className="text-sm text-muted">The Listing service is not reachable right now.</p>}
      {items !== null && items.length === 0 && <p className="text-sm text-muted">Nothing for sale at the moment.</p>}
      {items !== null && items.length > 0 && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => (
            <Link key={item.id} href={"/listings/" + item.id} className="border border-line bg-paper block">
              <ListingPhoto src={item.images[0]} alt={item.title} ratio="aspect-[4/3]" />
              <div className="p-3">
                <p className="font-display">{item.title}</p>
                <p className="text-sm font-semibold tabular-nums">{money(item.price)}</p>
              </div>
            </Link>
          ))}
        </div>
      )}

      <p className="text-[11px] text-muted">This page was made at {madeAt}, on the server, for this visit.</p>
    </div>
  );
}
