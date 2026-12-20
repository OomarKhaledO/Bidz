"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Plus } from "lucide-react";
import { listings } from "@/api";
import { EmptyBox, ErrorBox } from "@/components/AsyncState";
import EditListingModal from "@/components/EditListingModal";
import ListingThumb from "@/components/ListingThumb";
import StatusBadge from "@/components/StatusBadge";
import { useAsync } from "@/hooks/useAsync";
import { useApp } from "@/state/AppContext";
import type { Listing } from "@/types";
import { money } from "@/utils/format";

const smallButton = "px-3 py-1.5 text-xs border border-line hover:border-ink transition-colors disabled:opacity-60";

// Listing service: view all my listings and manage them.
export default function ListingsPage() {
  const router = useRouter();
  const { currentUser, ready, showToast } = useApp();

  let userId = "";
  if (currentUser) {
    userId = currentUser.id;
  }

  const mine = useAsync(async () => {
    if (userId === "") {
      return [] as Listing[];
    }
    return listings.mine();
  }, [userId]);

  const [editing, setEditing] = useState<Listing | null>(null);
  const [busyId, setBusyId] = useState("");

  // Signed-out visitors go to the sign-in page.
  useEffect(() => {
    if (ready && currentUser === null) {
      router.replace("/auth");
    }
  }, [ready, currentUser, router]);

  // Runs one change (sold, active, remove), then reloads the list.
  async function change(id: string, action: () => Promise<unknown>, successMessage: string) {
    setBusyId(id);
    try {
      await action();
      showToast(successMessage);
      await mine.reload();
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
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-line pb-4">
        <div>
          <h1 className="font-display text-3xl">Listing</h1>
          <p className="text-sm text-muted mt-1">Create, view and manage your own listings.</p>
        </div>
        <Link href="/create" className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium bg-ink text-ivory hover:bg-clay transition-colors">
          <Plus className="w-4 h-4" /> Create Listing
        </Link>
      </div>

      {mine.error && !mine.data && <ErrorBox error={mine.error} onRetry={mine.reload} />}

      {!mine.data && !mine.error && (
        <div className="space-y-3" aria-busy="true">
          <div className="h-24 bg-stone animate-pulse" />
          <div className="h-24 bg-stone animate-pulse" />
        </div>
      )}

      {mine.data && mine.data.length === 0 && (
        <EmptyBox action={<Link href="/create" className="text-xs text-clay hover:underline">Create your first listing</Link>}>
          You have no listings yet.
        </EmptyBox>
      )}

      {mine.data && mine.data.length > 0 && (
        <div className="space-y-3">
          {mine.data.map((item) => (
            <article key={item.id} className="border border-line bg-paper p-4 flex gap-4">
              <ListingThumb listing={item} />
              <div className="flex-1 min-w-0 space-y-2">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <Link href={"/listings/" + item.id} className="font-display text-lg leading-snug hover:text-clay">
                      {item.title}
                    </Link>
                    <p className="text-xs text-muted">{item.category} · {item.condition} · {item.offerCount} offers</p>
                  </div>
                  <div className="text-right tabular-nums space-y-1">
                    <p className="text-lg font-semibold">{money(item.price)}</p>
                    <StatusBadge status={item.status} />
                  </div>
                </div>

                <div className="flex flex-wrap gap-2">
                  <Link href={"/listings/" + item.id} className={smallButton}>View details</Link>
                  <button onClick={() => setEditing(item)} className={smallButton}>Edit</button>

                  {item.status === "active" && (
                    <button
                      disabled={busyId === item.id}
                      onClick={() => change(item.id, () => listings.update(item.id, { status: "sold" }), "Marked as sold.")}
                      className={smallButton}
                    >
                      Mark as sold
                    </button>
                  )}
                  {item.status !== "active" && (
                    <button
                      disabled={busyId === item.id}
                      onClick={() => change(item.id, () => listings.update(item.id, { status: "active" }), "Listing is active again.")}
                      className={smallButton}
                    >
                      Make active
                    </button>
                  )}

                  <button
                    disabled={busyId === item.id}
                    onClick={() => change(item.id, () => listings.remove(item.id), "Listing removed.")}
                    className={smallButton + " text-clay"}
                  >
                    Remove
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {editing && <EditListingModal listing={editing} onClose={() => setEditing(null)} onSaved={mine.reload} />}
    </div>
  );
}
