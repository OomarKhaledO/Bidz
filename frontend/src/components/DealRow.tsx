import Link from "next/link";
import { Check, MessageSquare, Star } from "lucide-react";
import { DEAL_BONUS } from "@/constants";
import type { Deal, Listing, User } from "@/types";
import { money } from "@/utils/format";
import { chattingLink } from "@/utils/links";
import { ghostBtn, primaryBtn } from "./buttonStyles";
import ListingThumb from "./ListingThumb";
import StatusBadge from "./StatusBadge";

type DealRowProps = {
  deal: Deal;
  currentUserId: string;
  listing: Listing;
  partner: User;
  busy: boolean;
  onConfirm: () => void;
  onRate: () => void;
};

// One deal: both sides confirm the handoff, then each side can rate once.
export default function DealRow({ deal, currentUserId, listing, partner, busy, onConfirm, onRate }: DealRowProps) {
  const isBuyer = currentUserId === deal.buyerId;

  // Work out which flags belong to me and which belong to the other person.
  let myConfirm = deal.sellerConfirmed;
  let theirConfirm = deal.buyerConfirmed;
  let myRated = deal.sellerRated;
  let role = "Selling to";
  if (isBuyer) {
    myConfirm = deal.buyerConfirmed;
    theirConfirm = deal.sellerConfirmed;
    myRated = deal.buyerRated;
    role = "Buying from";
  }

  const done = deal.status === "completed";
  const partnerFirstName = partner.name.split(" ")[0];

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
              {role} {partner.name} · {money(deal.amount)}
            </p>
          </div>
          <StatusBadge status={deal.status} />
        </div>

        <ul className="text-xs flex flex-wrap gap-x-5 gap-y-1">
          <li className={myConfirm ? "text-emerald" : "text-muted"}>
            {myConfirm ? "✓" : "○"} You confirmed the handoff
          </li>
          <li className={theirConfirm ? "text-emerald" : "text-muted"}>
            {theirConfirm ? "✓" : "○"} {partnerFirstName} confirmed the handoff
          </li>
        </ul>

        <div className="flex flex-wrap gap-2 pt-1">
          {!done && (
            <Link href={chattingLink(deal.offerId, deal.listingId)} className={ghostBtn + " inline-flex items-center gap-1.5"}>
              <MessageSquare className="w-3.5 h-3.5" /> Open conversation
            </Link>
          )}

          {!done && !myConfirm && (
            <button disabled={busy} onClick={onConfirm} className={primaryBtn}>Confirm handoff completed</button>
          )}

          {!done && myConfirm && !theirConfirm && (
            <span className="text-xs text-muted self-center">
              Waiting for {partnerFirstName} to confirm. You both earn +{DEAL_BONUS} credits then.
            </span>
          )}

          {done && !myRated && (
            <button onClick={onRate} className={primaryBtn + " inline-flex items-center gap-1.5"}>
              <Star className="w-3.5 h-3.5" /> Rate {partnerFirstName}
            </button>
          )}

          {done && myRated && (
            <span className="text-xs text-emerald inline-flex items-center gap-1">
              <Check className="w-3.5 h-3.5" /> You rated this deal
            </span>
          )}
        </div>
      </div>
    </article>
  );
}
