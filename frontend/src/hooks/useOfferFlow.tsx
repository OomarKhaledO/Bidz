"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import OfferModal from "@/components/OfferModal";
import { useApp } from "@/state/AppContext";
import type { Listing } from "@/types";

// The "make an offer" behaviour shared by every page that has an Offer button.
export function useOfferFlow(onSent?: () => void) {
  const { currentUser, showToast } = useApp();
  const router = useRouter();
  const [listing, setListing] = useState<Listing | null>(null);

  function openOffer(item: Listing) {
    if (currentUser === null) {
      router.push("/auth");
      return;
    }
    if (item.sellerId === currentUser.id) {
      showToast("You cannot make an offer on your own listing.", "warn");
      return;
    }
    setListing(item);
  }

  let offerModal = null;
  if (listing !== null) {
    offerModal = <OfferModal listing={listing} onClose={() => setListing(null)} onSent={onSent} />;
  }

  return { openOffer: openOffer, offerModal: offerModal };
}
