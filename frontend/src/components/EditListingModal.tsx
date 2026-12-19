"use client";

import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { X } from "lucide-react";
import { listings } from "@/api";
import { CONDITIONS } from "@/constants";
import { useApp } from "@/state/AppContext";
import type { Condition, Listing } from "@/types";

type EditListingModalProps = {
  listing: Listing;
  onClose: () => void;
  onSaved: () => void;
};

const fieldStyle = "w-full px-3 py-2 bg-paper border border-line focus:outline-none focus:border-ink";
const labelStyle = "block text-xs text-muted mb-1";

export default function EditListingModal({ listing, onClose, onSaved }: EditListingModalProps) {
  const { showToast } = useApp();
  const [title, setTitle] = useState(listing.title);
  const [price, setPrice] = useState(String(listing.price));
  const [condition, setCondition] = useState<Condition>(listing.condition);
  const [summary, setSummary] = useState(listing.summary);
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

    if (title.trim() === "") {
      setError("Add a title.");
      return;
    }
    if (!(Number(price) > 0)) {
      setError("Enter an asking price above 0.");
      return;
    }

    setBusy(true);
    setError("");
    try {
      await listings.update(listing.id, {
        title: title.trim(),
        price: Number(price),
        condition: condition,
        summary: summary.trim(),
      });
      showToast("Listing updated.");
      onSaved();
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
      <div role="dialog" aria-modal="true" aria-label="Edit listing" className="w-full max-w-md border border-ink bg-ivory p-6 space-y-4">
        <div className="flex items-center justify-between border-b border-line pb-3">
          <h2 className="font-display text-xl">Edit listing</h2>
          <button onClick={onClose} aria-label="Close" className="p-1 text-muted hover:text-ink">
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3 text-sm">
          <div>
            <label htmlFor="edit-title" className={labelStyle}>Title</label>
            <input id="edit-title" value={title} onChange={(e) => setTitle(e.target.value)} className={fieldStyle} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="edit-price" className={labelStyle}>Asking price (USD)</label>
              <input id="edit-price" type="number" min={1} value={price} onChange={(e) => setPrice(e.target.value)} className={fieldStyle + " tabular-nums"} />
            </div>
            <div>
              <label htmlFor="edit-condition" className={labelStyle}>Condition</label>
              <select id="edit-condition" value={condition} onChange={(e) => setCondition(e.target.value as Condition)} className={fieldStyle}>
                {CONDITIONS.map((name) => (
                  <option key={name}>{name}</option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label htmlFor="edit-summary" className={labelStyle}>Description</label>
            <textarea id="edit-summary" rows={4} value={summary} onChange={(e) => setSummary(e.target.value)} className={fieldStyle} />
          </div>

          {error !== "" && <p role="alert" className="text-xs text-clay border border-clay bg-clay/10 p-2.5">{error}</p>}

          <div className="flex justify-end gap-2 pt-1">
            <button type="button" onClick={onClose} className="px-4 py-2 border border-line text-xs">Cancel</button>
            <button type="submit" disabled={busy} className="px-4 py-2 bg-ink text-ivory hover:bg-clay text-xs font-medium disabled:opacity-60 transition-colors">
              {busy ? "Saving…" : "Save changes"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
