"use client";

import { useState } from "react";
import type { FormEvent } from "react";
import { useRouter } from "next/navigation";
import { admin } from "@/api";
import { useApp } from "@/state/AppContext";

const inputStyle = "flex-1 px-3 py-2 text-xs bg-ivory border border-line focus:outline-none focus:border-ink";

// "Report this listing". The report goes to the admin (Administration service).
export default function ReportListing({ listingId }: { listingId: string }) {
  const router = useRouter();
  const { currentUser, showToast } = useApp();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");

  async function handleSend(event: FormEvent) {
    event.preventDefault();
    if (currentUser === null) {
      router.push("/auth");
      return;
    }
    const text = reason.trim();
    if (text === "") {
      return;
    }
    try {
      await admin.reportListing(listingId, text);
      showToast("Report sent to the admin.");
      setOpen(false);
      setReason("");
    } catch (err) {
      if (err instanceof Error) {
        showToast(err.message, "warn");
      }
    }
  }

  if (!open) {
    return (
      <button onClick={() => setOpen(true)} className="text-xs text-muted hover:text-clay underline">
        Report this listing
      </button>
    );
  }

  return (
    <form onSubmit={handleSend} className="flex gap-2 text-xs">
      <input
        aria-label="Reason for the report"
        value={reason}
        onChange={(e) => setReason(e.target.value)}
        placeholder="What is wrong with this listing?"
        className={inputStyle}
      />
      <button type="submit" className="px-3.5 py-2 text-xs border border-ink hover:bg-ink hover:text-ivory transition-colors">Send</button>
      <button type="button" onClick={() => setOpen(false)} className="px-2 text-muted hover:text-ink">Cancel</button>
    </form>
  );
}
