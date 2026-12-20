import type { Metadata } from "next";
import PublicStatsView from "@/components/PublicStatsView";
import { loadPublicStats } from "@/lib/publicStats";
import { clockTime } from "@/utils/format";

export const metadata: Metadata = {
  title: "Community — Bidz",
};

// ISR (Incremental Static Regeneration).
// Next builds this page once and serves it as a ready file. After 60 seconds, the next
// visitor still gets the old file, and Next builds a new one in the background.
// Why ISR: the totals are the same for everybody and do not need to be exact to the second,
// so one build per minute is enough and the Administration service is not asked for every visit.
export const revalidate = 60;

export default async function CommunityPage() {
  const stats = await loadPublicStats(60);
  const madeAt = clockTime(new Date());

  return (
    <div className="space-y-6">
      <div className="border-b border-line pb-4">
        <h1 className="font-display text-3xl">Community</h1>
        <p className="text-sm text-muted mt-1">The Bidz marketplace in numbers.</p>
      </div>

      <PublicStatsView stats={stats} />

      <p className="text-[11px] text-muted">
        This page was made at {madeAt}. The numbers are renewed at most once a minute.
      </p>
    </div>
  );
}
