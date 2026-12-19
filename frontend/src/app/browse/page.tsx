"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Search } from "lucide-react";
import { listings } from "@/api";
import { CardGridSkeleton, EmptyBox, ErrorBox } from "@/components/AsyncState";
import ListingCard from "@/components/ListingCard";
import { CATEGORIES, CONDITIONS, DISTRICTS, MAX_PRICE } from "@/constants";
import { useAsync } from "@/hooks/useAsync";
import { useOfferFlow } from "@/hooks/useOfferFlow";
import { useUsers } from "@/hooks/useUsers";

const SORTS: [string, string][] = [
  ["featured", "Featured first"],
  ["price-asc", "Price: low to high"],
  ["price-desc", "Price: high to low"],
  ["offers", "Most offers"],
];

const labelStyle = "block text-[11px] uppercase tracking-[0.1em] text-muted mb-1";
const controlStyle = "w-full px-2.5 py-2 bg-ivory border border-line";

// Next.js needs the page that reads the URL to sit inside a Suspense box.
export default function BrowsePage() {
  return (
    <Suspense fallback={<CardGridSkeleton />}>
      <Browse />
    </Suspense>
  );
}

function Browse() {
  const router = useRouter();
  const searchParams = useSearchParams();

  // The filters live in the URL, so a filtered search can be shared or bookmarked.
  const q = searchParams.get("q") || "";
  const category = searchParams.get("category") || "All";
  const condition = searchParams.get("condition") || "All";
  const location = searchParams.get("location") || "All";
  const maxPrice = Number(searchParams.get("maxPrice") || MAX_PRICE);
  const sort = searchParams.get("sort") || "featured";

  // Changes one filter in the URL. A value equal to its default is removed from the URL.
  function setParam(key: string, value: string, defaultValue: string) {
    const params = new URLSearchParams(window.location.search);
    if (value === defaultValue || value === "") {
      params.delete(key);
    } else {
      params.set(key, value);
    }
    const text = params.toString();
    if (text === "") {
      router.replace("/browse");
    } else {
      router.replace("/browse?" + text);
    }
  }

  // The search box types freely and updates the URL after a short pause.
  const [searchText, setSearchText] = useState(q);

  useEffect(() => {
    setSearchText(q);
  }, [q]);

  useEffect(() => {
    const timer = setTimeout(() => {
      if (searchText !== q) {
        setParam("q", searchText, "");
      }
    }, 250);
    return () => clearTimeout(timer);
  }, [searchText]);

  const result = useAsync(
    () => listings.list({ q: q, category: category, condition: condition, location: location, maxPrice: maxPrice, sort: sort }),
    [q, category, condition, location, maxPrice, sort]
  );

  const { openOffer, offerModal } = useOfferFlow(result.reload);

  const items = result.data ? result.data.items : [];
  const { userById } = useUsers(items.map((item) => item.sellerId));

  function resetFilters() {
    router.replace("/browse");
  }

  let gridStyle = "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 transition-opacity";
  if (result.loading) {
    gridStyle = gridStyle + " opacity-60";
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-line pb-5">
        <div>
          <h1 className="font-display text-3xl">Market</h1>
          <p className="text-sm text-muted mt-1">Browse, search and filter listings.</p>
        </div>
        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 text-muted absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            aria-label="Search listings"
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            placeholder="Search listings..."
            className="w-full pl-9 pr-3 py-2 text-sm bg-paper border border-line focus:outline-none focus:border-ink"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 p-4 bg-paper border border-line text-xs">
        <div>
          <label htmlFor="filter-category" className={labelStyle}>Category</label>
          <select id="filter-category" value={category} onChange={(e) => setParam("category", e.target.value, "All")} className={controlStyle}>
            {CATEGORIES.map((name) => (
              <option key={name}>{name}</option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="filter-condition" className={labelStyle}>Condition</label>
          <select id="filter-condition" value={condition} onChange={(e) => setParam("condition", e.target.value, "All")} className={controlStyle}>
            <option>All</option>
            {CONDITIONS.map((name) => (
              <option key={name}>{name}</option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="filter-location" className={labelStyle}>District</label>
          <select id="filter-location" value={location} onChange={(e) => setParam("location", e.target.value, "All")} className={controlStyle}>
            <option>All</option>
            {DISTRICTS.map((name) => (
              <option key={name}>{name}</option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="filter-price" className={labelStyle + " tabular-nums"}>Max asking: ${maxPrice}</label>
          <input
            id="filter-price"
            type="range"
            min={100}
            max={MAX_PRICE}
            step={50}
            value={maxPrice}
            onChange={(e) => setParam("maxPrice", e.target.value, String(MAX_PRICE))}
            className="w-full accent-clay mt-2"
          />
        </div>
        <div>
          <label htmlFor="filter-sort" className={labelStyle}>Sort</label>
          <select id="filter-sort" value={sort} onChange={(e) => setParam("sort", e.target.value, "featured")} className={controlStyle}>
            {SORTS.map(([value, name]) => (
              <option key={value} value={value}>{name}</option>
            ))}
          </select>
        </div>
      </div>

      {result.error && !result.data && <ErrorBox error={result.error} onRetry={result.reload} />}
      {!result.data && !result.error && <CardGridSkeleton />}
      {result.data && items.length === 0 && (
        <EmptyBox
          action={
            <button onClick={resetFilters} className="px-4 py-2 text-xs border border-ink hover:bg-ink hover:text-ivory transition-colors">
              Reset filters
            </button>
          }
        >
          No listings match those filters.
        </EmptyBox>
      )}
      {result.data && items.length > 0 && (
        <div className={gridStyle}>
          {items.map((item) => (
            <ListingCard key={item.id} item={item} seller={userById(item.sellerId)} onOffer={openOffer} />
          ))}
        </div>
      )}

      {offerModal}
    </div>
  );
}
