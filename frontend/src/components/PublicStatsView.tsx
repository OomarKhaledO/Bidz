import type { PublicStats } from "@/types";

type BoxProps = {
  label: string;
  value: number;
};

function Box({ label, value }: BoxProps) {
  return (
    <div className="border border-line bg-paper p-5">
      <p className="text-[11px] uppercase tracking-[0.12em] text-muted">{label}</p>
      <p className="text-4xl font-semibold tabular-nums mt-1">{value}</p>
    </div>
  );
}

// The three public numbers. Used by the Community page (ISR) and the Status page (SSR).
// This component has no "use client", so it is rendered on the server.
export default function PublicStatsView({ stats }: { stats: PublicStats | null }) {
  if (stats === null) {
    return (
      <div className="border border-line bg-paper p-5 text-sm text-muted">
        The statistics are not available right now. Please try again in a minute.
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
      <Box label="Members" value={stats.members} />
      <Box label="Active listings" value={stats.activeListings} />
      <Box label="Completed deals" value={stats.completedDeals} />
    </div>
  );
}
