"use client";

import { admin } from "@/api";
import { ErrorBox } from "@/components/AsyncState";
import { useAsync } from "@/hooks/useAsync";

type StatBoxProps = {
  label: string;
  value: number;
  note?: string;
};

function StatBox({ label, value, note }: StatBoxProps) {
  let noteText = null;
  if (note) {
    noteText = <p className="text-[11px] text-muted mt-1">{note}</p>;
  }
  return (
    <div className="border border-line bg-paper p-5">
      <p className="text-[11px] uppercase tracking-[0.12em] text-muted">{label}</p>
      <p className="text-4xl font-semibold tabular-nums mt-1">{value}</p>
      {noteText}
    </div>
  );
}

// View Statistics: the counts for the whole marketplace.
export default function Statistics() {
  const stats = useAsync(() => admin.stats(), []);

  if (stats.error && !stats.data) {
    return <ErrorBox error={stats.error} onRetry={stats.reload} />;
  }
  if (!stats.data) {
    return <div className="h-40 bg-stone animate-pulse" aria-busy="true" aria-label="Loading" />;
  }

  const s = stats.data;
  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
      <StatBox label="Members" value={s.users} note={s.suspendedUsers + " suspended"} />
      <StatBox
        label="Listings"
        value={s.activeListings + s.soldListings + s.removedListings}
        note={s.activeListings + " active · " + s.soldListings + " sold · " + s.removedListings + " removed"}
      />
      <StatBox label="Offers" value={s.offers} note={s.pendingOffers + " pending"} />
      <StatBox label="Deals" value={s.deals} note={s.completedDeals + " completed"} />
      <StatBox label="Open reports" value={s.openReports} />
    </div>
  );
}
