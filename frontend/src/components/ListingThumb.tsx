import Link from "next/link";
import type { Listing } from "@/types";
import ListingPhoto from "./ListingPhoto";

export default function ListingThumb({ listing }: { listing: Listing }) {
  return (
    <Link href={"/listings/" + listing.id} className="w-20 shrink-0 hidden sm:block">
      <ListingPhoto src={listing.images[0]} alt={listing.title} ratio="aspect-square" />
    </Link>
  );
}
