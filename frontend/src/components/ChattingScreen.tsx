"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { listings } from "@/api";
import ChattingPanel from "@/chatting/ChattingPanel";
import { useAsync } from "@/hooks/useAsync";
import { useApp } from "@/state/AppContext";

type ChattingScreenProps = {
  conversationId: string;
};

// The marketplace only gives the Chatting service the page frame and the offer it was opened from.
// The conversation screen itself is src/chatting/ChattingPanel.tsx.
export default function ChattingScreen({ conversationId }: ChattingScreenProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { currentUser, ready } = useApp();

  let offerId = "";
  if (searchParams.get("offerId")) {
    offerId = searchParams.get("offerId") as string;
  }
  let listingId = "";
  if (searchParams.get("listingId")) {
    listingId = searchParams.get("listingId") as string;
  }

  // Shows the listing title above the room when we know which listing it is about.
  const listing = useAsync(async () => {
    if (listingId === "") {
      return null;
    }
    try {
      return await listings.get(listingId);
    } catch (err) {
      return null;
    }
  }, [listingId]);

  // Signed-out visitors go to the sign-in page.
  useEffect(() => {
    if (ready && currentUser === null) {
      router.replace("/auth");
    }
  }, [ready, currentUser, router]);

  if (!ready || currentUser === null) {
    return <div className="h-64 bg-stone animate-pulse" aria-busy="true" aria-label="Loading" />;
  }

  let aboutLine = null;
  if (listing.data) {
    aboutLine = (
      <p className="text-xs text-muted">
        About{" "}
        <Link href={"/listings/" + listing.data.id} className="text-ink font-medium hover:text-clay">
          {listing.data.title}
        </Link>
        {" · "}
        <Link href="/deals" className="text-clay hover:underline">
          Back to Deal
        </Link>
      </p>
    );
  }

  return (
    <div className="space-y-5">
      <div className="border-b border-line pb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs uppercase tracking-[0.14em] text-muted">Conversations</p>
          <h1 className="font-display text-3xl mt-1">Chatting</h1>
        </div>
        {aboutLine}
      </div>

      <section className="border border-line bg-paper" aria-label="Chatting">
        <ChattingPanel conversationId={conversationId} offerId={offerId} listingId={listingId} currentUser={currentUser} />
      </section>
    </div>
  );
}
