import Link from "next/link";
import { MessageSquare } from "lucide-react";
import type { Listing, Offer, User } from "@/types";
import { money, timeAgo } from "@/utils/format";
import { chattingLink } from "@/utils/links";
import { ghostBtn, primaryBtn } from "./buttonStyles";
import ListingThumb from "./ListingThumb";
import StatusBadge from "./StatusBadge";

type OfferRowProps = {
  offer: Offer;
  side: "sent" | "received";
  listing: Listing;
  partner: User;
  busy: boolean;
  onAccept: () => void;
  onReject: () => void;
  onWithdraw: () => void;
};

// One offer in the "sent" or "received" list. The buttons call functions given by the page.
export default function OfferRow({ offer, side, listing, partner, busy, onAccept, onReject, onWithdraw }: OfferRowProps) {
  const isPending = offer.status === "pending";

  let direction = "From";
  if (side === "sent") {
    direction = "To";
  }

  return (
    <article className="border border-line bg-paper p-4 flex gap-4">
      <ListingThumb listing={listing} />
      <div className="flex-1 min-w-0 space-y-2">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="min-w-0">
            <Link href={"/listings/" + listing.id} className="font-display text-lg leading-snug hover:text-clay">
              {listing.title}
            </Link>
            <p className="text-xs text-muted">
              {direction} {partner.name} · {timeAgo(offer.createdAt)}
            </p>
          </div>
          <div className="text-right tabular-nums space-y-1">
            <p className="text-lg font-semibold">{money(offer.amount)}</p>
            <StatusBadge status={offer.status} />
          </div>
        </div>

        {offer.message !== "" && <p className="text-xs text-muted">“{offer.message}”</p>}
        {offer.meetupNote !== "" && <p className="text-[11px] text-muted">Meetup: {offer.meetupNote}</p>}

        <div className="flex flex-wrap gap-2 pt-1">
          {side === "received" && isPending && (
            <>
              <button disabled={busy} onClick={onAccept} className={primaryBtn}>Accept</button>
              <button disabled={busy} onClick={onReject} className={ghostBtn}>Decline</button>
            </>
          )}

          {side === "sent" && isPending && (
            <button disabled={busy} onClick={onWithdraw} className={ghostBtn}>Withdraw (refund credit)</button>
          )}

          {offer.status === "accepted" && (
            <>
              <Link href={chattingLink(offer.id, offer.listingId)} className={primaryBtn + " inline-flex items-center gap-1.5"}>
                <MessageSquare className="w-3.5 h-3.5" /> Open conversation
              </Link>
              <Link href="/deals" className={ghostBtn}>Go to Deal</Link>
            </>
          )}
        </div>
      </div>
    </article>
  );
}
