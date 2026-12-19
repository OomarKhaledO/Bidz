import Link from "next/link";
import type { Listing, User } from "@/types";
import { money } from "@/utils/format";
import ListingPhoto from "./ListingPhoto";

type ListingCardProps = {
  item: Listing;
  seller: User;
  tall?: boolean;
  onOffer: (item: Listing) => void;
};

export default function ListingCard({ item, seller, tall = false, onOffer }: ListingCardProps) {
  let ratio = "aspect-[4/3]";
  if (tall) {
    ratio = "aspect-[3/4]";
  }

  return (
    <article className="group border border-line bg-paper flex flex-col justify-between">
      <div>
        <Link href={"/listings/" + item.id} className="block">
          <ListingPhoto src={item.images[0]} alt={item.title} ratio={ratio} />
        </Link>
        <div className="p-4 space-y-2">
          <div className="flex items-center justify-between text-[11px] text-muted">
            <span>{item.category}</span>
            <span className="px-1.5 py-0.5 bg-ivory border border-line text-ink">{item.condition}</span>
          </div>
          <Link href={"/listings/" + item.id} className="block">
            <h3 className="font-display text-lg leading-snug group-hover:text-clay transition-colors">{item.title}</h3>
          </Link>
          <p className="text-xs text-muted line-clamp-2">{item.summary}</p>
        </div>
      </div>

      <div className="px-4 py-3 border-t border-line flex items-center justify-between gap-2">
        <div className="tabular-nums">
          <span className="text-base font-semibold">{money(item.price)}</span>
          <span className="block text-[10px] text-muted">
            {seller.name} · ★ {seller.rating}
          </span>
        </div>
        <div className="flex items-center gap-1.5">
          <Link href={"/listings/" + item.id} className="px-2.5 py-1.5 border border-line hover:border-ink text-xs">
            Details
          </Link>
          <button onClick={() => onOffer(item)} className="px-2.5 py-1.5 bg-ink text-ivory hover:bg-clay text-xs transition-colors">
            Offer
          </button>
        </div>
      </div>
    </article>
  );
}
