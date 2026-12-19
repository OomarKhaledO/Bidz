"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { offers } from "@/api";
import { EmptyBox, ErrorBox } from "@/components/AsyncState";
import OfferRow from "@/components/OfferRow";
import { useAsync } from "@/hooks/useAsync";
import { useListingsByIds } from "@/hooks/useListingsByIds";
import { useUsers } from "@/hooks/useUsers";
import { useApp } from "@/state/AppContext";
import type { Offer } from "@/types";

// Next.js needs the page that reads the URL to sit inside a Suspense box.
export default function OffersPage() {
  return (
    <Suspense fallback={null}>
      <Offers />
    </Suspense>
  );
}

function Offers() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { currentUser, ready, refresh, showToast } = useApp();

  // ?tab=received shows the offers on my listings. Anything else shows the offers I placed.
  let tab: "sent" | "received" = "sent";
  if (searchParams.get("tab") === "received") {
    tab = "received";
  }

  let userId = "";
  if (currentUser) {
    userId = currentUser.id;
  }

  const sent = useAsync(async () => {
    if (userId === "") {
      return [] as Offer[];
    }
    return offers.sent();
  }, [userId]);

  const received = useAsync(async () => {
    if (userId === "") {
      return [] as Offer[];
    }
    return offers.received();
  }, [userId]);

  const [busyId, setBusyId] = useState("");

  // Signed-out visitors go to the sign-in page.
  useEffect(() => {
    if (ready && currentUser === null) {
      router.replace("/auth");
    }
  }, [ready, currentUser, router]);

  // The listings and the people behind every offer on screen.
  const allOffers: Offer[] = [];
  if (sent.data) {
    allOffers.push(...sent.data);
  }
  if (received.data) {
    allOffers.push(...received.data);
  }
  const personIds: string[] = [];
  for (const offer of allOffers) {
    personIds.push(offer.buyerId);
    personIds.push(offer.sellerId);
  }
  const { listingById } = useListingsByIds(allOffers.map((offer) => offer.listingId));
  const { userById } = useUsers(personIds);

  // Runs one action (accept, decline, withdraw), then reloads everything that changed.
  async function runAction(id: string, action: () => Promise<unknown>, successMessage: string) {
    setBusyId(id);
    try {
      await action();
      showToast(successMessage);
      await sent.reload();
      await received.reload();
      await refresh();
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

  const current = tab === "sent" ? sent : received;

  let waitingForMe = 0;
  if (received.data) {
    waitingForMe = received.data.filter((offer) => offer.status === "pending").length;
  }

  let emptyText = "You haven’t placed any offers yet.";
  if (tab === "received") {
    emptyText = "No offers on your listings yet.";
  }

  return (
    <div className="space-y-6">
      <div className="border-b border-line pb-4">
        <h1 className="font-display text-3xl">Offers</h1>
        <p className="text-sm text-muted mt-1">Place or withdraw offers, check their status, and respond to offers on your listings.</p>
      </div>

      <div className="flex flex-wrap gap-2">
        <button
          onClick={() => router.replace("/offers?tab=sent")}
          className={"px-3.5 py-1.5 text-xs border " + (tab === "sent" ? "bg-ink text-ivory border-ink" : "bg-paper border-line hover:border-ink")}
        >
          Offers I placed
        </button>
        <button
          onClick={() => router.replace("/offers?tab=received")}
          className={"px-3.5 py-1.5 text-xs border inline-flex items-center gap-2 " + (tab === "received" ? "bg-ink text-ivory border-ink" : "bg-paper border-line hover:border-ink")}
        >
          Offers I received
          {waitingForMe > 0 && (
            <span className="min-w-[16px] h-4 px-1 bg-clay text-ivory text-[10px] inline-flex items-center justify-center tabular-nums">{waitingForMe}</span>
          )}
        </button>
      </div>

      {current.error && !current.data && <ErrorBox error={current.error} onRetry={current.reload} />}

      {!current.data && !current.error && (
        <div className="space-y-3" aria-busy="true">
          <div className="h-28 bg-stone animate-pulse" />
          <div className="h-28 bg-stone animate-pulse" />
        </div>
      )}

      {current.data && current.data.length === 0 && (
        <EmptyBox action={<Link href="/browse" className="text-xs text-clay hover:underline">Go to Market</Link>}>
          {emptyText}
        </EmptyBox>
      )}

      {current.data && current.data.length > 0 && (
        <div className="space-y-3">
          {current.data.map((offer) => {
            let partnerId = offer.buyerId;
            if (tab === "sent") {
              partnerId = offer.sellerId;
            }
            return (
              <OfferRow
                key={offer.id}
                offer={offer}
                side={tab}
                listing={listingById(offer.listingId)}
                partner={userById(partnerId)}
                busy={busyId === offer.id}
                onAccept={() => runAction(offer.id, () => offers.accept(offer.id), "Offer accepted. The deal is open.")}
                onReject={() => runAction(offer.id, () => offers.reject(offer.id), "Offer declined. Buyer’s credit refunded.")}
                onWithdraw={() => runAction(offer.id, () => offers.withdraw(offer.id), "Offer withdrawn. Credit refunded.")}
              />
            );
          })}
        </div>
      )}
    </div>
  );
}
