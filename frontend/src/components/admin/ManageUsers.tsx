"use client";

import { useState } from "react";
import Link from "next/link";
import { admin } from "@/api";
import { ErrorBox } from "@/components/AsyncState";
import { ghostBtn } from "@/components/buttonStyles";
import { useAsync } from "@/hooks/useAsync";
import { useApp } from "@/state/AppContext";

// Manage User Accounts: suspend or reinstate a member.
export default function ManageUsers() {
  const { showToast } = useApp();
  const members = useAsync(() => admin.users(), []);
  const [busyId, setBusyId] = useState("");

  async function runAction(id: string, action: () => Promise<void>, message: string) {
    setBusyId(id);
    try {
      await action();
      showToast(message);
      await members.reload();
    } catch (err) {
      if (err instanceof Error) {
        showToast(err.message, "warn");
      }
    }
    setBusyId("");
  }

  if (members.error && !members.data) {
    return <ErrorBox error={members.error} onRetry={members.reload} />;
  }
  if (!members.data) {
    return <div className="h-40 bg-stone animate-pulse" aria-busy="true" aria-label="Loading" />;
  }

  const rows = [];
  for (const user of members.data) {
    let statusText = null;
    if (user.status === "suspended") {
      statusText = (
        <span className="text-[10px] uppercase tracking-[0.1em] px-1.5 py-0.5 border border-clay text-clay">Suspended</span>
      );
    }
    let roleText = null;
    if (user.role === "admin") {
      roleText = (
        <span className="text-[10px] uppercase tracking-[0.1em] px-1.5 py-0.5 border border-ink">Admin</span>
      );
    }

    // An admin cannot be suspended, so there is no button for admins.
    let actionButton = null;
    if (user.role !== "admin") {
      if (user.status === "suspended") {
        actionButton = (
          <button
            disabled={busyId === user.id}
            onClick={() => runAction(user.id, () => admin.reinstateUser(user.id), "Account reinstated.")}
            className={ghostBtn}
          >
            Reinstate
          </button>
        );
      } else {
        actionButton = (
          <button
            disabled={busyId === user.id}
            onClick={() => runAction(user.id, () => admin.suspendUser(user.id), "Account suspended.")}
            className={ghostBtn}
          >
            Suspend
          </button>
        );
      }
    }

    rows.push(
      <li key={user.id} className="px-5 py-3 flex items-center justify-between gap-4 text-sm">
        <div className="min-w-0">
          <p className="flex flex-wrap items-center gap-2">
            <Link href={"/account/" + user.id} className="hover:text-clay">
              {user.name}
            </Link>
            {roleText}
            {statusText}
          </p>
          <p className="text-[11px] text-muted truncate">
            {user.email} · {user.location}
          </p>
        </div>
        {actionButton}
      </li>
    );
  }

  return (
    <section className="border border-line bg-paper">
      <h2 className="font-display text-xl p-5 border-b border-line">Members ({members.data.length})</h2>
      <ul className="divide-y divide-line">{rows}</ul>
    </section>
  );
}
