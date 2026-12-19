"use client";

import { useState } from "react";
import Link from "next/link";
import { admin } from "@/api";
import { EmptyBox, ErrorBox } from "@/components/AsyncState";
import StatusBadge from "@/components/StatusBadge";
import { ghostBtn, primaryBtn } from "@/components/buttonStyles";
import { useAsync } from "@/hooks/useAsync";
import { useUsers } from "@/hooks/useUsers";
import { useApp } from "@/state/AppContext";
import type { Listing } from "@/types";
import { money, timeAgo } from "@/utils/format";

// Manage Listings: open reports first, then every listing.
export default function ManageListings() {
  const { showToast } = useApp();
  const reports = useAsync(() => admin.reports(), []);
  const all = useAsync(() => admin.listings(), []);
  const [busyId, setBusyId] = useState("");

  // The listings and members that show up on this page.
  const listingList: Listing[] = [];
  if (all.data) {
    listingList.push(...all.data);
  }
  const personIds: string[] = [];
  for (const listing of listingList) {
    personIds.push(listing.sellerId);
  }
  if (reports.data) {
    for (const report of reports.data) {
      personIds.push(report.reporterId);
    }
  }
  const people = useUsers(personIds);

  function findListing(id: string): Listing | null {
    for (const listing of listingList) {
      if (listing.id === id) {
        return listing;
      }
    }
    return null;
  }

  async function runAction(id: string, action: () => Promise<void>, message: string) {
    setBusyId(id);
    try {
      await action();
      showToast(message);
      await reports.reload();
      await all.reload();
    } catch (err) {
      if (err instanceof Error) {
        showToast(err.message, "warn");
      }
    }
    setBusyId("");
  }

  if (reports.error && !reports.data) {
    return <ErrorBox error={reports.error} onRetry={reports.reload} />;
  }
  if (all.error && !all.data) {
    return <ErrorBox error={all.error} onRetry={all.reload} />;
  }
  if (!reports.data || !all.data) {
    return <div className="h-40 bg-stone animate-pulse" aria-busy="true" aria-label="Loading" />;
  }

  // Open reports.
  let reportArea = null;
  if (reports.data.length === 0) {
    reportArea = <EmptyBox>No open reports.</EmptyBox>;
  } else {
    const cards = [];
    for (const report of reports.data) {
      const listing = findListing(report.listingId);
      let title = "Listing unavailable";
      if (listing) {
        title = listing.title;
      }
      cards.push(
        <li key={report.id} className="border border-line bg-paper p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="min-w-0 space-y-1">
            <p className="text-sm font-medium">
              <Link href={"/listings/" + report.listingId} className="hover:text-clay">
                {title}
              </Link>
            </p>
            <p className="text-sm">“{report.reason}”</p>
            <p className="text-[11px] text-muted">
              Reported by {people.userById(report.reporterId).name} · {timeAgo(report.createdAt)}
            </p>
          </div>
          <div className="flex gap-2 shrink-0">
            <button
              disabled={busyId === report.id}
              onClick={() => runAction(report.id, () => admin.removeListing(report.listingId), "Listing removed.")}
              className={primaryBtn}
            >
              Remove listing
            </button>
            <button
              disabled={busyId === report.id}
              onClick={() => runAction(report.id, () => admin.dismissReport(report.id), "Report dismissed.")}
              className={ghostBtn}
            >
              Dismiss report
            </button>
          </div>
        </li>
      );
    }
    reportArea = <ul className="space-y-3">{cards}</ul>;
  }

  // All listings.
  const rows = [];
  for (const listing of listingList) {
    let actionButton = null;
    if (listing.status === "removed") {
      actionButton = (
        <button
          disabled={busyId === listing.id}
          onClick={() => runAction(listing.id, () => admin.restoreListing(listing.id), "Listing restored.")}
          className={ghostBtn}
        >
          Restore
        </button>
      );
    } else {
      actionButton = (
        <button
          disabled={busyId === listing.id}
          onClick={() => runAction(listing.id, () => admin.removeListing(listing.id), "Listing removed.")}
          className={ghostBtn}
        >
          Remove
        </button>
      );
    }
    rows.push(
      <li key={listing.id} className="px-5 py-3 flex items-center justify-between gap-4 text-sm">
        <div className="min-w-0">
          <Link href={"/listings/" + listing.id} className="block truncate hover:text-clay">
            {listing.title}
          </Link>
          <p className="text-[11px] text-muted">
            {money(listing.price)} · {people.userById(listing.sellerId).name}
          </p>
        </div>
        <div className="flex items-center gap-3 shrink-0">
          <StatusBadge status={listing.status} />
          {actionButton}
        </div>
      </li>
    );
  }

  return (
    <div className="space-y-8">
      <section className="space-y-3">
        <h2 className="font-display text-xl">Open reports ({reports.data.length})</h2>
        {reportArea}
      </section>

      <section className="border border-line bg-paper">
        <h2 className="font-display text-xl p-5 border-b border-line">All listings ({listingList.length})</h2>
        <ul className="divide-y divide-line">{rows}</ul>
      </section>
    </div>
  );
}
