"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Coins } from "lucide-react";
import { balance } from "@/api";
import { ErrorBox } from "@/components/AsyncState";
import { DEAL_BONUS, OFFER_STAKE } from "@/constants";
import { useAsync } from "@/hooks/useAsync";
import { useApp } from "@/state/AppContext";
import type { LedgerEntry } from "@/types";
import { timeAgo } from "@/utils/format";

// The simulated packs a member can add.
const PACKS: number[] = [5, 10, 25];

export default function BalancePage() {
  const router = useRouter();
  const { currentUser, ready, credits, refresh, showToast } = useApp();
  const [busyPack, setBusyPack] = useState(0);

  let userId = "";
  if (currentUser) {
    userId = currentUser.id;
  }

  // The history loads again whenever the credits change.
  const ledger = useAsync(async () => {
    if (userId === "") {
      return [] as LedgerEntry[];
    }
    return balance.ledger();
  }, [userId, credits]);

  // Signed-out visitors go to the sign-in page.
  useEffect(() => {
    if (ready && currentUser === null) {
      router.replace("/auth");
    }
  }, [ready, currentUser, router]);

  async function topUp(amount: number) {
    setBusyPack(amount);
    try {
      await balance.topUp(amount);
      await refresh();
      showToast("Added " + amount + " credits.");
    } catch (err) {
      if (err instanceof Error) {
        showToast(err.message, "warn");
      }
    }
    setBusyPack(0);
  }

  if (!ready || currentUser === null) {
    return <div className="h-64 bg-stone animate-pulse" aria-busy="true" aria-label="Loading" />;
  }

  const packButtons = [];
  for (const amount of PACKS) {
    packButtons.push(
      <button
        key={amount}
        disabled={busyPack !== 0}
        onClick={() => topUp(amount)}
        className="py-2.5 border border-line hover:border-ink text-sm tabular-nums disabled:opacity-60 transition-colors"
      >
        +{amount}
      </button>
    );
  }

  let history = null;
  if (ledger.error && !ledger.data) {
    history = (
      <div className="p-5">
        <ErrorBox error={ledger.error} onRetry={ledger.reload} />
      </div>
    );
  } else if (!ledger.data) {
    history = (
      <div className="p-5 space-y-2" aria-busy="true">
        <div className="h-8 bg-stone animate-pulse" />
        <div className="h-8 bg-stone animate-pulse" />
        <div className="h-8 bg-stone animate-pulse" />
      </div>
    );
  } else {
    const rows = [];
    for (const entry of ledger.data) {
      let color = "text-clay";
      let sign = "";
      if (entry.delta > 0) {
        color = "text-emerald";
        sign = "+";
      }
      rows.push(
        <li key={entry.id} className="px-5 py-3 flex items-center justify-between gap-4 text-sm">
          <div className="min-w-0">
            <p className="truncate">{entry.label}</p>
            <p className="text-[11px] text-muted">{timeAgo(entry.createdAt)}</p>
          </div>
          <span className={"font-mono tabular-nums font-medium " + color}>
            {sign}
            {entry.delta}
          </span>
        </li>
      );
    }
    history = <ul className="divide-y divide-line">{rows}</ul>;
  }

  return (
    <div className="space-y-8">
      <div className="border-b border-line pb-4">
        <h1 className="font-display text-3xl">Balance</h1>
        <p className="text-sm text-muted mt-1">View your credits and add more.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-4 space-y-4">
          <div className="border border-ink bg-paper p-6">
            <p className="text-[11px] uppercase tracking-[0.12em] text-muted">Your balance</p>
            <p className="flex items-center gap-2 text-5xl font-semibold tabular-nums mt-1">
              <Coins className="w-8 h-8 text-amber" /> {credits}
            </p>
          </div>

          <div className="border border-line bg-paper p-5 space-y-3">
            <h2 className="font-display text-lg">Add Balance</h2>
            <div className="grid grid-cols-3 gap-2">{packButtons}</div>
            <p className="text-[11px] text-muted">Packs are simulated while payments are out of scope.</p>
          </div>

          <ul className="border border-line bg-paper p-5 space-y-2 text-xs text-muted list-disc list-inside">
            <li>Each offer stakes {OFFER_STAKE} credit.</li>
            <li>Declined or withdrawn offers are refunded in full.</li>
            <li>Completed deals earn +{DEAL_BONUS} credits for both sides.</li>
          </ul>
        </div>

        <section className="lg:col-span-8 border border-line bg-paper">
          <h2 className="font-display text-lg p-5 border-b border-line">History</h2>
          {history}
        </section>
      </div>
    </div>
  );
}
