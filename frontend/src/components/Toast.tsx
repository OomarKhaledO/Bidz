"use client";

import { useApp } from "@/state/AppContext";

// The small message that pops up in the corner.
export default function Toast() {
  const { toast } = useApp();

  if (toast === null) {
    return null;
  }

  let colors = "bg-ink text-ivory";
  if (toast.tone === "warn") {
    colors = "bg-clay text-ivory";
  }

  return (
    <div key={toast.key} role="status" className={"fixed bottom-5 right-5 z-50 px-4 py-2.5 border border-ink text-xs " + colors}>
      {toast.message}
    </div>
  );
}
