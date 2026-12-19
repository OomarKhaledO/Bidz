"use client";

import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { Star, X } from "lucide-react";
import { deal } from "@/api";
import { useApp } from "@/state/AppContext";

type RatingModalProps = {
  dealId: string;
  partnerName: string;
  onClose: () => void;
  onDone: () => void;
};

const STARS = [1, 2, 3, 4, 5];

export default function RatingModal({ dealId, partnerName, onClose, onDone }: RatingModalProps) {
  const { showToast } = useApp();
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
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
      await deal.review({ dealId: dealId, rating: rating, comment: comment });
      showToast("Rating of " + rating + "/5 posted for " + partnerName + ".");
      onDone();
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
      <div role="dialog" aria-modal="true" aria-label="Rate this deal" className="w-full max-w-md border border-ink bg-ivory p-6 space-y-4">
        <div className="flex items-start justify-between gap-4 border-b border-line pb-3">
          <div>
            <p className="text-[11px] uppercase tracking-[0.12em] text-emerald font-medium">Completed deal</p>
            <h2 className="font-display text-xl mt-0.5">Rate {partnerName}</h2>
          </div>
          <button onClick={onClose} aria-label="Close" className="p-1 text-muted hover:text-ink">
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 text-sm">
          <fieldset>
            <legend className="text-xs text-muted mb-1.5">Rating</legend>
            <div className="flex gap-1" role="radiogroup" aria-label="Star rating">
              {STARS.map((n) => (
                <button
                  key={n}
                  type="button"
                  role="radio"
                  aria-checked={rating === n}
                  aria-label={n + " star" + (n > 1 ? "s" : "")}
                  onClick={() => setRating(n)}
                  className="p-0.5"
                >
                  <Star className={"w-7 h-7 " + (n <= rating ? "text-amber fill-amber" : "text-line")} />
                </button>
              ))}
            </div>
          </fieldset>

          <div>
            <label htmlFor="rating-comment" className="block text-xs text-muted mb-1">Comment (optional)</label>
            <textarea
              id="rating-comment"
              rows={3}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="How was the handoff?"
              className="w-full px-3 py-2 bg-paper border border-line focus:outline-none focus:border-ink"
            />
          </div>

          {error !== "" && <p role="alert" className="text-xs text-clay border border-clay bg-clay/10 p-2.5">{error}</p>}

          <div className="flex justify-end gap-2">
            <button type="button" onClick={onClose} className="px-4 py-2 border border-line text-xs">Cancel</button>
            <button type="submit" disabled={busy} className="px-4 py-2 bg-ink text-ivory hover:bg-clay text-xs font-medium disabled:opacity-60 transition-colors">
              {busy ? "Posting…" : "Post rating"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
