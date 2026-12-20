import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "How moderation works — Bidz",
};

// SSG (Static Site Generation).
// The text never changes between visitors, and it needs no data from any service.
// Next builds this page once when the project is built and serves the same file every time.
export const dynamic = "force-static";

export default function ModerationRulesPage() {
  return (
    <div className="space-y-6 max-w-2xl">
      <div className="border-b border-line pb-4">
        <h1 className="font-display text-3xl">How moderation works</h1>
        <p className="text-sm text-muted mt-1">What happens when something on Bidz looks wrong.</p>
      </div>

      <section className="space-y-2">
        <h2 className="font-display text-xl">Reporting a listing</h2>
        <p className="text-sm">
          Any signed-in member can report a listing and write the reason. You can have only one open
          report on the same listing at a time.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="font-display text-xl">What an admin can do</h2>
        <ul className="list-disc pl-5 text-sm space-y-1">
          <li>Dismiss a report when the listing is fine. The listing stays online.</li>
          <li>Remove a listing. Its open reports are closed and the seller is told.</li>
          <li>Restore a removed listing when it was removed by mistake.</li>
        </ul>
      </section>

      <section className="space-y-2">
        <h2 className="font-display text-xl">Member accounts</h2>
        <p className="text-sm">
          An admin can suspend a member. A suspended member cannot sign in until an admin reinstates
          the account. Admin accounts cannot be suspended.
        </p>
      </section>
    </div>
  );
}
