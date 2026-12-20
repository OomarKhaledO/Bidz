"use client";

import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { useRouter } from "next/navigation";
import { listings } from "@/api";
import { CATEGORIES, CONDITIONS } from "@/constants";
import { useApp } from "@/state/AppContext";
import type { Condition } from "@/types";

const labelStyle = "block text-xs uppercase tracking-[0.1em] text-muted mb-1";
const fieldStyle = "w-full px-3 py-2 bg-ivory border border-line focus:outline-none focus:border-ink";
const DEMO_PHOTO = "https://images.unsplash.com/photo-1578749556568-bc2c40e68b61?auto=format&fit=crop&w=1200&q=80";

// Listing service: Create Listing.
export default function CreateListingPage() {
  const router = useRouter();
  const { currentUser, ready, showToast } = useApp();

  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("Ceramics");
  const [condition, setCondition] = useState<Condition>("Very Good");
  const [price, setPrice] = useState("");
  const [location, setLocation] = useState("");
  const [photo, setPhoto] = useState(DEMO_PHOTO);
  const [history, setHistory] = useState("");
  const [summary, setSummary] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  // Signed-out visitors go to the sign-in page.
  useEffect(() => {
    if (ready && currentUser === null) {
      router.replace("/auth");
    }
  }, [ready, currentUser, router]);

  // The meetup area starts as the member's own area.
  useEffect(() => {
    if (currentUser && location === "") {
      setLocation(currentUser.location);
    }
  }, [currentUser]);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError("");

    if (title.trim() === "") {
      setError("Add a title.");
      return;
    }
    if (!(Number(price) > 0)) {
      setError("Enter an asking price above 0.");
      return;
    }

    let images: string[] = [];
    if (photo.trim() !== "") {
      images = [photo.trim()];
    }
    let description = summary.trim();
    if (description === "") {
      description = "Listed directly by the seller for local inspection.";
    }

    setBusy(true);
    try {
      const created = await listings.create({
        title: title.trim(),
        category: category,
        condition: condition,
        price: Number(price),
        location: location.trim(),
        images: images,
        summary: description,
        history: history.trim(),
      });
      showToast("Listing created.");
      router.push("/listings/" + created.id);
    } catch (err) {
      if (err instanceof Error) {
        setError(err.message);
      } else {
        setError("Something went wrong.");
      }
      setBusy(false);
    }
  }

  if (!ready || currentUser === null) {
    return null;
  }

  return (
    <div className="max-w-2xl mx-auto">
      <div className="border-b border-line pb-4 mb-6">
        <h1 className="font-display text-3xl">Create Listing</h1>
      </div>

      <form onSubmit={handleSubmit} className="border border-line bg-paper p-6 space-y-4 text-sm">
        <div>
          <label htmlFor="create-title" className={labelStyle}>Title</label>
          <input id="create-title" required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g., Olivetti Lettera 32 Typewriter with Case" className={fieldStyle} />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label htmlFor="create-category" className={labelStyle}>Category</label>
            <select id="create-category" value={category} onChange={(e) => setCategory(e.target.value)} className={fieldStyle}>
              {CATEGORIES.filter((name) => name !== "All").map((name) => (
                <option key={name}>{name}</option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="create-condition" className={labelStyle}>Condition</label>
            <select id="create-condition" value={condition} onChange={(e) => setCondition(e.target.value as Condition)} className={fieldStyle}>
              {CONDITIONS.map((name) => (
                <option key={name}>{name}</option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="create-price" className={labelStyle}>Asking price (USD)</label>
            <input id="create-price" type="number" required min={1} value={price} onChange={(e) => setPrice(e.target.value)} placeholder="320" className={fieldStyle + " tabular-nums"} />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label htmlFor="create-location" className={labelStyle}>Pickup / meetup area</label>
            <input id="create-location" value={location} onChange={(e) => setLocation(e.target.value)} className={fieldStyle} />
          </div>
          <div>
            <label htmlFor="create-photo" className={labelStyle}>Photo URL</label>
            <input id="create-photo" type="url" value={photo} onChange={(e) => setPhoto(e.target.value)} className={fieldStyle} />
          </div>
        </div>

        <div>
          <label htmlFor="create-history" className={labelStyle}>History &amp; what’s included</label>
          <input id="create-history" value={history} onChange={(e) => setHistory(e.target.value)} placeholder="Service history, original packaging, defects..." className={fieldStyle} />
        </div>

        <div>
          <label htmlFor="create-summary" className={labelStyle}>Description</label>
          <textarea id="create-summary" rows={4} value={summary} onChange={(e) => setSummary(e.target.value)} placeholder="Describe the item and how it works in daily use." className={fieldStyle} />
        </div>

        {error !== "" && <p role="alert" className="text-xs text-clay border border-clay bg-clay/10 p-2.5">{error}</p>}

        <div className="flex justify-end gap-3 pt-2">
          <button type="button" onClick={() => router.push("/listings")} className="px-4 py-2 border border-line text-xs">Cancel</button>
          <button type="submit" disabled={busy} className="px-5 py-2 bg-ink text-ivory hover:bg-clay text-xs font-medium disabled:opacity-60 transition-colors">
            {busy ? "Creating…" : "Create Listing"}
          </button>
        </div>
      </form>
    </div>
  );
}
