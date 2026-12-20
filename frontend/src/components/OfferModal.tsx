"use client";

import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { X } from "lucide-react";
import { offers } from "@/api";
import { OFFER_STAKE } from "@/constants";
import { useApp } from "@/state/AppContext";
import type { Listing } from "@/types";
import { money } from "@/utils/format";

type OfferModalProps = {
  listing: Listing;
  onClose: () => void;
  onSent?: () => void;
};

const fieldStyle = "w-full px-3 py-2 bg-paper border border-line focus:outline-none focus:border-ink";

export default function OfferModal({ listing, onClose, onSent }: OfferModalProps) {
  const { credits, refresh, showToast } = useApp();
  const [amount, setAmount] = useState(String(Math.round(listing.price * 0.92)));
  const [meetup, setMeetup] = useState(listing.location);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  // Escape closes the window.
  useEffect(() => {
    function handleKey(event: KeyboardEvent) {
      if (event.key === "Escape") {
        onClose();
      }
    }
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [onClose]);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      await offers.place({ listingId: listing.id, amount: Number(amount), message: message, meetupNote: meetup });
      await refresh();
      showToast("Offer of " + money(Number(amount)) + " sent. " + OFFER_STAKE + " credit staked.");
      if (onSent) {
        onSent();
      }
      onClose();
    } catch (err) {
      if (err instanceof Error) {
        setError(err.message);
      } else {
        setError("Something went wrong.");
      }
      setBusy(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-ink/50 flex items-center justify-center p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <div role="dialog" aria-modal="true" aria-label="Place an offer" className="w-full max-w-md border border-ink bg-ivory p-6 space-y-4">
        <div className="flex items-start justify-between gap-4 border-b border-line pb-3">
          <div>
            <p className="text-[11px] uppercase tracking-[0.12em] text-clay font-medium">Place offer · stakes {OFFER_STAKE} credit</p>
            <h2 className="font-display text-xl mt-0.5">{listing.title}</h2>
          </div>
          <button onClick={onClose} aria-label="Close" className="p-1 text-muted hover:text-ink">
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3 text-sm">
          <div className="flex items-center justify-between text-xs bg-paper border border-line p-2.5 tabular-nums">
            <span>Asking price: {money(listing.price)}</span>
            <span>Your balance: {credits} credits</span>
          </div>
          <div>
            <label htmlFor="offer-amount" className="block text-xs text-muted mb-1">Your offer (USD)</label>
            <input id="offer-amount" type="number" required min={1} value={amount} onChange={(e) => setAmount(e.target.value)} className={fieldStyle + " tabular-nums"} />
          </div>
          <div>
            <label htmlFor="offer-meetup" className="block text-xs text-muted mb-1">Meetup spot</label>
            <input id="offer-meetup" value={meetup} onChange={(e) => setMeetup(e.target.value)} className={fieldStyle} />
          </div>
          <div>
            <label htmlFor="offer-note" className="block text-xs text-muted mb-1">Note to seller</label>
            <textarea id="offer-note" rows={3} value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Inspection timing, questions, or handoff terms..." className={fieldStyle} />
          </div>

          {error !== "" && <p role="alert" className="text-xs text-clay border border-clay bg-clay/10 p-2.5">{error}</p>}

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={onClose} className="px-4 py-2 border border-line text-xs">Cancel</button>
            <button type="submit" disabled={busy} className="px-4 py-2 bg-clay text-ivory text-xs font-medium disabled:opacity-60">
              {busy ? "Sending…" : "Send offer (−" + OFFER_STAKE + " credit)"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
