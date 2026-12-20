import type { Metadata } from "next";
import Link from "next/link";
import { CATEGORIES, CONDITIONS } from "@/constants";

export const metadata: Metadata = {
  title: "Categories and conditions — Bidz",
};

// SSG (Static Site Generation).
// The categories and conditions are fixed by the Listing service contract and never change
// between visitors, so this page needs no data at request time.
// Next builds it once when the project is built and serves the same file every time.
export const dynamic = "force-static";

export default function CategoriesPage() {
  return (
    <div className="space-y-6 max-w-2xl">
      <div className="border-b border-line pb-4">
        <h1 className="font-display text-3xl">Categories and conditions</h1>
        <p className="text-sm text-muted mt-1">How items are grouped and graded on Bidz.</p>
      </div>

      <section className="space-y-2">
        <h2 className="font-display text-xl">Categories</h2>
        <ul className="grid sm:grid-cols-2 gap-2">
          {CATEGORIES.map((name) => (
            <li key={name}>
              <Link href={"/browse?category=" + encodeURIComponent(name)} className="block border border-line bg-paper px-3 py-2 text-sm hover:border-ink">
                {name}
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className="space-y-2">
        <h2 className="font-display text-xl">Conditions</h2>
        <p className="text-sm text-muted">From best to worst. Sellers pick one when they create a listing.</p>
        <ul className="list-disc pl-5 text-sm space-y-1">
          {CONDITIONS.map((name) => (
            <li key={name}>{name}</li>
          ))}
        </ul>
      </section>
    </div>
  );
}
