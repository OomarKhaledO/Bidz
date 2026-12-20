import type { Metadata } from "next";
import PublicStatsView from "@/components/PublicStatsView";
import { loadPublicStats } from "@/lib/publicStats";
import { clockTime } from "@/utils/format";

export const metadata: Metadata = {
  title: "Platform status — Bidz",
};

// SSR (Server-Side Rendering).
// Next builds this page again on the server for every single request. Nothing is kept.
// Why SSR: a status page must show the situation right now, and a page that was made
// a minute ago could say "online" when the service has just gone down.
export const dynamic = "force-dynamic";

export default async function StatusPage() {
  const stats = await loadPublicStats(null);
  const madeAt = clockTime(new Date());

  let online = false;
  if (stats !== null) {
    online = true;
  }

  let light = "bg-clay";
  let words = "Offline";
  if (online) {
    light = "bg-emerald";
    words = "Online";
  }

  return (
    <div className="space-y-6">
      <div className="border-b border-line pb-4">
        <h1 className="font-display text-3xl">Platform status</h1>
        <p className="text-sm text-muted mt-1">Checked on the server every time you open this page.</p>
      </div>

      <div className="border border-line bg-paper p-5 flex items-center gap-3">
        <span className={"inline-block w-2.5 h-2.5 " + light} />
        <p className="text-sm">
          <span className="font-medium">Administration service:</span> {words}
        </p>
      </div>

      <PublicStatsView stats={stats} />

      <p className="text-[11px] text-muted">This page was made at {madeAt}.</p>
    </div>
  );
}
