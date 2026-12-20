"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { deal } from "@/api";
import { EmptyBox, ErrorBox } from "@/components/AsyncState";
import DealRow from "@/components/DealRow";
import RatingModal from "@/components/RatingModal";
import { useAsync } from "@/hooks/useAsync";
import { useListingsByIds } from "@/hooks/useListingsByIds";
import { useUsers } from "@/hooks/useUsers";
import { useApp } from "@/state/AppContext";
import type { Deal } from "@/types";

type RatingTarget = {
  dealId: string;
  partnerName: string;
};

// Deal service: View Deal, Confirm Deal, Rate Parties.
export default function DealsPage() {
  const router = useRouter();
  const { currentUser, ready, refresh, showToast } = useApp();

  let userId = "";
  if (currentUser) {
    userId = currentUser.id;
  }

  const deals = useAsync(async () => {
    if (userId === "") {
      return [] as Deal[];
    }
    return deal.list();
  }, [userId]);

  const [busyId, setBusyId] = useState("");
  const [ratingTarget, setRatingTarget] = useState<RatingTarget | null>(null);

  // Signed-out visitors go to the sign-in page.
  useEffect(() => {
    if (ready && currentUser === null) {
      router.replace("/auth");
    }
  }, [ready, currentUser, router]);

  const list = deals.data ? deals.data : [];
  const personIds: string[] = [];
  for (const item of list) {
    personIds.push(item.buyerId);
    personIds.push(item.sellerId);
  }
  const { listingById } = useListingsByIds(list.map((item) => item.listingId));
  const { userById } = useUsers(personIds);

  // Reloads the deals and the credits in the header.
  async function reloadAll() {
    await deals.reload();
    await refresh();
  }

  async function handleConfirm(dealId: string) {
    setBusyId(dealId);
    try {
      await deal.confirm(dealId);
      showToast("Handoff confirmed.");
      await reloadAll();
    } catch (err) {
      if (err instanceof Error) {
        showToast(err.message, "warn");
      }
    }
    setBusyId("");
  }

  if (!ready || currentUser === null) {
    return null;
  }

  return (
    <div className="space-y-6">
      <div className="border-b border-line pb-4">
        <h1 className="font-display text-3xl">Deal</h1>
        <p className="text-sm text-muted mt-1">A deal starts when an offer is accepted. Confirm the handoff, then rate the other party.</p>
      </div>

      {deals.error && !deals.data && <ErrorBox error={deals.error} onRetry={deals.reload} />}

      {!deals.data && !deals.error && (
        <div className="space-y-3" aria-busy="true">
          <div className="h-28 bg-stone animate-pulse" />
          <div className="h-28 bg-stone animate-pulse" />
        </div>
      )}

      {deals.data && list.length === 0 && (
        <EmptyBox action={<Link href="/offers" className="text-xs text-clay hover:underline">Go to Offers</Link>}>
          No deals yet.
        </EmptyBox>
      )}

      {deals.data && list.length > 0 && (
        <div className="space-y-3">
          {list.map((item) => {
            let partnerId = item.buyerId;
            if (item.buyerId === currentUser.id) {
              partnerId = item.sellerId;
            }
            const partner = userById(partnerId);
            return (
              <DealRow
                key={item.id}
                deal={item}
                currentUserId={currentUser.id}
                listing={listingById(item.listingId)}
                partner={partner}
                busy={busyId === item.id}
                onConfirm={() => handleConfirm(item.id)}
                onRate={() => setRatingTarget({ dealId: item.id, partnerName: partner.name })}
              />
            );
          })}
        </div>
      )}

      {ratingTarget && (
        <RatingModal
          dealId={ratingTarget.dealId}
          partnerName={ratingTarget.partnerName}
          onClose={() => setRatingTarget(null)}
          onDone={reloadAll}
        />
      )}
    </div>
  );
}
