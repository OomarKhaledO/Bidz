"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { MapPin } from "lucide-react";
import { account, deal, listings } from "@/api";
import { ErrorBox } from "@/components/AsyncState";
import ListingCard from "@/components/ListingCard";
import StarRating from "@/components/StarRating";
import { useAsync } from "@/hooks/useAsync";
import { useOfferFlow } from "@/hooks/useOfferFlow";
import { useUsers } from "@/hooks/useUsers";
import { useApp } from "@/state/AppContext";
import type { Listing, Review, User } from "@/types";
import { timeAgo } from "@/utils/format";

type AccountViewProps = {
  // Empty means "my own account".
  userId: string;
};

// The initials shown in the square avatar.
function initialsOf(name: string): string {
  const words = name.split(" ");
  let letters = "";
  for (const word of words) {
    if (word.length > 0 && letters.length < 2) {
      letters = letters + word[0];
    }
  }
  return letters;
}

export default function AccountView({ userId }: AccountViewProps) {
  const router = useRouter();
  const { currentUser, ready, refresh, showToast } = useApp();

  let profileId = userId;
  if (profileId === "" && currentUser) {
    profileId = currentUser.id;
  }
  let isOwn = false;
  if (currentUser && profileId === currentUser.id) {
    isOwn = true;
  }

  // Loads the member again when my own bio changes.
  let bioKey = "";
  if (currentUser) {
    bioKey = currentUser.bio;
  }

  const member = useAsync(async () => {
    if (profileId === "") {
      return null;
    }
    const found = await account.getUsers([profileId]);
    if (found.length === 0) {
      return null;
    }
    return found[0];
  }, [profileId, bioKey]);

  const reviews = useAsync(async () => {
    if (profileId === "") {
      return [] as Review[];
    }
    return deal.reviewsFor(profileId);
  }, [profileId]);

  const theirListings = useAsync(async () => {
    if (profileId === "") {
      return [] as Listing[];
    }
    if (isOwn) {
      return listings.mine();
    }
    const result = await listings.list({});
    const mineOnly: Listing[] = [];
    for (const item of result.items) {
      if (item.sellerId === profileId) {
        mineOnly.push(item);
      }
    }
    return mineOnly;
  }, [profileId, isOwn]);

  const reviewerIds: string[] = [];
  if (reviews.data) {
    for (const review of reviews.data) {
      reviewerIds.push(review.reviewerId);
    }
  }
  const reviewers = useUsers(reviewerIds);
  const sellerLookup = useUsers([profileId]);
  const offerFlow = useOfferFlow(theirListings.reload);

  const [editing, setEditing] = useState(false);
  const [bio, setBio] = useState("");

  // Signed-out visitors go to the sign-in page.
  useEffect(() => {
    if (ready && currentUser === null && userId === "") {
      router.replace("/auth");
    }
  }, [ready, currentUser, userId, router]);

  if (!ready || profileId === "") {
    return <div className="h-64 bg-stone animate-pulse" aria-busy="true" aria-label="Loading" />;
  }
  if (member.error && !member.data) {
    return <ErrorBox error={member.error} onRetry={member.reload} />;
  }
  if (member.loading && !member.data) {
    return <div className="h-64 bg-stone animate-pulse" aria-busy="true" aria-label="Loading" />;
  }
  if (!member.data) {
    return <ErrorBox error={new Error("Member not found.")} />;
  }

  const u: User = member.data;

  async function saveBio() {
    try {
      await account.updateBio(bio.trim());
      await refresh();
      await member.reload();
      setEditing(false);
      showToast("Profile updated.");
    } catch (err) {
      if (err instanceof Error) {
        showToast(err.message, "warn");
      }
    }
  }

  function startEditing() {
    setBio(u.bio);
    setEditing(true);
  }

  // The bio, or the edit box while editing.
  let bioArea = null;
  if (editing) {
    bioArea = (
      <div className="space-y-2 pt-1">
        <textarea
          aria-label="Bio"
          rows={3}
          value={bio}
          onChange={(e) => setBio(e.target.value)}
          className="w-full px-3 py-2 text-sm bg-ivory border border-line focus:outline-none focus:border-ink"
        />
        <div className="flex gap-2">
          <button onClick={saveBio} className="px-3 py-1.5 text-xs bg-ink text-ivory hover:bg-clay transition-colors">
            Save
          </button>
          <button onClick={() => setEditing(false)} className="px-3 py-1.5 text-xs border border-line">
            Cancel
          </button>
        </div>
      </div>
    );
  } else {
    let editLink = null;
    if (isOwn) {
      editLink = (
        <button onClick={startEditing} className="text-xs text-clay hover:underline">
          Edit bio
        </button>
      );
    }
    bioArea = (
      <>
        <p className="text-sm text-muted leading-relaxed max-w-2xl">{u.bio}</p>
        {editLink}
      </>
    );
  }

  let suspendedBadge = null;
  if (u.status === "suspended") {
    suspendedBadge = (
      <span className="text-[10px] uppercase tracking-[0.1em] px-1.5 py-0.5 border border-clay text-clay">Suspended</span>
    );
  }

  // The ratings this member received.
  let reviewList = null;
  if (reviews.data && reviews.data.length === 0) {
    reviewList = <p className="text-sm text-muted">No ratings yet. They appear after a deal is completed.</p>;
  } else if (reviews.data) {
    const cards = [];
    for (const r of reviews.data) {
      cards.push(
        <li key={r.id} className="border border-line bg-paper p-4 space-y-2">
          <div className="flex items-center justify-between">
            <StarRating value={r.rating} />
            <span className="text-[11px] text-muted">{timeAgo(r.createdAt)}</span>
          </div>
          <p className="text-sm">“{r.comment}”</p>
          <p className="text-[11px] text-muted">
            {reviewers.userById(r.reviewerId).name} · {r.listingTitle}
          </p>
        </li>
      );
    }
    reviewList = <ul className="grid grid-cols-1 md:grid-cols-2 gap-4">{cards}</ul>;
  }

  // The listings this member has.
  let listingsTitle = "Listings by " + u.name.split(" ")[0];
  if (isOwn) {
    listingsTitle = "My listings";
  }
  let listingsArea = null;
  if (theirListings.data && theirListings.data.length === 0) {
    let createLink = null;
    if (isOwn) {
      createLink = (
        <Link href="/create" className="text-clay hover:underline">
          Create Listing
        </Link>
      );
    }
    listingsArea = (
      <p className="text-sm text-muted">
        Nothing listed. {createLink}
      </p>
    );
  } else if (theirListings.data) {
    const cards = [];
    for (const item of theirListings.data) {
      cards.push(
        <ListingCard key={item.id} item={item} seller={sellerLookup.userById(item.sellerId)} onOffer={offerFlow.openOffer} />
      );
    }
    listingsArea = <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">{cards}</div>;
  }

  return (
    <div className="space-y-10">
      <section className="border border-line bg-paper p-6 flex flex-col sm:flex-row gap-6">
        <div
          className="w-20 h-20 shrink-0 bg-ink text-ivory font-display text-3xl flex items-center justify-center"
          aria-hidden="true"
        >
          {initialsOf(u.name)}
        </div>
        <div className="flex-1 space-y-2">
          <div className="flex flex-wrap items-baseline gap-x-3">
            <h1 className="font-display text-3xl">{u.name}</h1>
            <span className="text-xs text-muted">{u.handle}</span>
            {suspendedBadge}
          </div>
          <p className="text-xs text-muted inline-flex items-center gap-1">
            <MapPin className="w-3 h-3" /> {u.location} · Member since {u.joined}
          </p>
          {bioArea}
        </div>
        <div className="sm:text-right tabular-nums">
          <p className="text-4xl font-semibold">{u.rating}</p>
          <StarRating value={u.rating} />
          <p className="text-[11px] text-muted mt-1">{u.reviewCount} ratings</p>
        </div>
      </section>

      <section>
        <h2 className="font-display text-2xl border-b border-ink pb-2 mb-6">Ratings received</h2>
        {reviewList}
      </section>

      <section>
        <h2 className="font-display text-2xl border-b border-ink pb-2 mb-6">{listingsTitle}</h2>
        {listingsArea}
      </section>

      {offerFlow.offerModal}
    </div>
  );
}
