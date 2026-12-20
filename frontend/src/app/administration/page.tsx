"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import ManageListings from "@/components/admin/ManageListings";
import ManageUsers from "@/components/admin/ManageUsers";
import Statistics from "@/components/admin/Statistics";
import TrafficPanel from "@/components/admin/TrafficPanel";
import { useApp } from "@/state/AppContext";

type AdminTab = "listings" | "users" | "stats" | "traffic";

const TABS: { id: AdminTab; label: string }[] = [
  { id: "listings", label: "Manage Listings" },
  { id: "users", label: "Manage User Accounts" },
  { id: "stats", label: "View Statistics" },
  { id: "traffic", label: "Live Traffic" },
];

export default function AdministrationPage() {
  const router = useRouter();
  const { currentUser, ready } = useApp();
  const [tab, setTab] = useState<AdminTab>("listings");

  // Signed-out visitors go to sign-in. Members who are not admins go home.
  useEffect(() => {
    if (!ready) {
      return;
    }
    if (currentUser === null) {
      router.replace("/auth");
    } else if (currentUser.role !== "admin") {
      router.replace("/");
    }
  }, [ready, currentUser, router]);

  if (!ready || currentUser === null || currentUser.role !== "admin") {
    return <div className="h-64 bg-stone animate-pulse" aria-busy="true" aria-label="Loading" />;
  }

  const tabButtons = [];
  for (const item of TABS) {
    let look = "border-transparent text-muted hover:text-ink";
    if (item.id === tab) {
      look = "border-ink text-ink";
    }
    tabButtons.push(
      <button
        key={item.id}
        onClick={() => setTab(item.id)}
        className={"px-4 py-2 text-sm border-b-2 -mb-px transition-colors " + look}
      >
        {item.label}
      </button>
    );
  }

  let body = null;
  if (tab === "listings") {
    body = <ManageListings />;
  } else if (tab === "users") {
    body = <ManageUsers />;
  } else if (tab === "stats") {
    body = <Statistics />;
  } else {
    body = <TrafficPanel />;
  }

  return (
    <div className="space-y-6">
      <div className="border-b border-line pb-4">
        <h1 className="font-display text-3xl">Administration</h1>
        <p className="text-sm text-muted mt-1">Manage listings, manage user accounts and view statistics.</p>
      </div>
      <div className="flex flex-wrap border-b border-line">{tabButtons}</div>
      {body}
    </div>
  );
}
