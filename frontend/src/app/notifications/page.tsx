"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { notifications } from "@/api";
import { EmptyBox, ErrorBox } from "@/components/AsyncState";
import { useAsync } from "@/hooks/useAsync";
import { useApp } from "@/state/AppContext";
import type { AppNotification } from "@/types";
import { timeAgo } from "@/utils/format";

export default function NotificationsPage() {
  const router = useRouter();
  const { currentUser, ready, refresh } = useApp();

  let userId = "";
  if (currentUser) {
    userId = currentUser.id;
  }

  const feed = useAsync(async () => {
    if (userId === "") {
      return [] as AppNotification[];
    }
    return notifications.list();
  }, [userId]);

  // Signed-out visitors go to the sign-in page.
  useEffect(() => {
    if (ready && currentUser === null) {
      router.replace("/auth");
    }
  }, [ready, currentUser, router]);

  let unread = 0;
  if (feed.data) {
    for (const n of feed.data) {
      if (!n.read) {
        unread = unread + 1;
      }
    }
  }

  // Opening a notification marks it read, then goes to its link.
  async function openNotification(n: AppNotification) {
    if (!n.read) {
      await notifications.markRead(n.id);
    }
    await refresh();
    if (n.link) {
      router.push(n.link);
    } else {
      router.push("/offers");
    }
  }

  async function markAll() {
    await notifications.markAllRead();
    await feed.reload();
    await refresh();
  }

  if (!ready || currentUser === null) {
    return <div className="h-64 bg-stone animate-pulse" aria-busy="true" aria-label="Loading" />;
  }

  let body = null;
  if (feed.error && !feed.data) {
    body = <ErrorBox error={feed.error} onRetry={feed.reload} />;
  } else if (!feed.data) {
    body = (
      <div className="space-y-2" aria-busy="true">
        <div className="h-16 bg-stone animate-pulse" />
        <div className="h-16 bg-stone animate-pulse" />
        <div className="h-16 bg-stone animate-pulse" />
      </div>
    );
  } else if (feed.data.length === 0) {
    body = <EmptyBox>You’re all caught up.</EmptyBox>;
  } else {
    const rows = [];
    for (const n of feed.data) {
      let rowLook = "";
      let dotLook = "bg-transparent";
      let titleLook = "";
      if (!n.read) {
        rowLook = "bg-clay/5";
        dotLook = "bg-clay";
        titleLook = "font-semibold";
      }
      rows.push(
        <li key={n.id}>
          <button
            onClick={() => openNotification(n)}
            className={"w-full text-left px-5 py-4 flex gap-3 hover:bg-sand transition-colors " + rowLook}
          >
            <span className={"mt-1.5 w-2 h-2 shrink-0 " + dotLook} />
            <span className="flex-1 min-w-0">
              <span className={"block text-sm " + titleLook}>{n.title}</span>
              <span className="block text-xs text-muted mt-0.5">{n.detail}</span>
            </span>
            <span className="text-[11px] text-muted shrink-0">{timeAgo(n.createdAt)}</span>
          </button>
        </li>
      );
    }
    body = <ul className="border border-line bg-paper divide-y divide-line">{rows}</ul>;
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex items-end justify-between gap-4 border-b border-line pb-4">
        <div>
          <h1 className="font-display text-3xl">Notification</h1>
          <p className="text-sm text-muted mt-1">View your notifications and mark them as read.</p>
        </div>
        <button
          onClick={markAll}
          disabled={unread === 0}
          className="px-3 py-1.5 text-xs border border-line hover:border-ink disabled:opacity-50 disabled:hover:border-line transition-colors"
        >
          Mark all read
        </button>
      </div>
      {body}
    </div>
  );
}
