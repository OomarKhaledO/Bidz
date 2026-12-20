"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bell, Coins, LogOut, Plus, User } from "lucide-react";
import { useApp } from "@/state/AppContext";
import BidzLogo from "./BidzLogo";

// Names match the services in the team's use-case diagram.
const NAV: [string, string][] = [
  ["/browse", "Market"],
  ["/featured", "Featured"],
  ["/listings", "Listing"],
  ["/offers", "Offers"],
  ["/deals", "Deal"],
  ["/balance", "Balance"],
  ["/chatting", "Chatting"],
];

const iconButton = "border border-line bg-paper hover:border-ink";

export default function Header() {
  const pathname = usePathname();
  const { currentUser, credits, unreadCount, ready } = useApp();

  function isActive(to: string): boolean {
    return pathname === to || pathname.startsWith(to + "/");
  }

  // The Administration link shows only for an admin account.
  const navItems = [...NAV];
  if (currentUser !== null && currentUser.role === "admin") {
    navItems.push(["/administration", "Administration"]);
  }

  const mobileItems = [...navItems, ["/notifications", "Notification"], ["/account", "Account"]];

  return (
    <header className="sticky top-0 z-30 bg-ivory/95 border-b border-line">
      <div className="max-w-[1340px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        <div className="flex items-center gap-6 min-w-0">
          <Link href="/" title="Bidz home">
            <BidzLogo size={30} />
          </Link>
          <nav className="hidden lg:flex items-center gap-5 text-sm" aria-label="Main">
            {navItems.map(([to, name]) => (
              <Link
                key={to}
                href={to}
                className={
                  "py-1 border-b transition-colors " +
                  (isActive(to) ? "border-clay text-ink font-medium" : "border-transparent text-muted hover:text-ink")
                }
              >
                {name}
              </Link>
            ))}
          </nav>
        </div>

        <div className="flex items-center gap-2 sm:gap-3">
          {ready && currentUser !== null && (
            <>
              <Link href="/create" className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs sm:text-sm font-medium bg-ink text-ivory hover:bg-clay transition-colors">
                <Plus className="w-3.5 h-3.5" /> Create Listing
              </Link>
              <Link href="/balance" title="Balance" className={"hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs tabular-nums " + iconButton}>
                <Coins className="w-3.5 h-3.5 text-amber" /> {credits} credits
              </Link>
              <Link href="/notifications" aria-label="Notification" className={"relative p-2 " + iconButton}>
                <Bell className="w-4 h-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 bg-clay text-ivory text-[10px] flex items-center justify-center tabular-nums">
                    {unreadCount}
                  </span>
                )}
              </Link>
              <Link href="/account" className={"inline-flex items-center gap-2 px-2.5 py-1.5 text-xs " + iconButton}>
                <User className="w-3.5 h-3.5 text-emerald" />
                <span className="hidden md:inline font-medium">{currentUser.name.split(" ")[0]}</span>
              </Link>
              <Link href="/auth" title="Switch account / sign out" className="p-2 text-muted hover:text-ink">
                <LogOut className="w-4 h-4" />
              </Link>
            </>
          )}
          {ready && currentUser === null && (
            <Link href="/auth" className="px-3 py-1.5 text-xs sm:text-sm border border-ink hover:bg-ink hover:text-ivory transition-colors">
              Sign in / Sign up
            </Link>
          )}
        </div>
      </div>

      <nav className="lg:hidden border-t border-line px-4 py-2 flex items-center gap-2 overflow-x-auto text-xs" aria-label="Main (mobile)">
        {mobileItems.map(([to, name]) => (
          <Link
            key={to}
            href={to}
            className={
              "shrink-0 px-2.5 py-1 border " +
              (isActive(to) ? "bg-ink text-ivory border-ink" : "bg-paper text-muted border-line")
            }
          >
            {name}
          </Link>
        ))}
      </nav>
    </header>
  );
}
