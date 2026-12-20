import type { User } from "@/types";

// ─────────────────────────────────────────────────────────────────────────────
// CHATTING SERVICE MOUNT POINT
//
// This file belongs to whoever builds the Chatting service. The marketplace shows
// <ChattingPanel /> inside the Chatting page and nothing else touches it.
// Replace the placeholder below with the real screen:
// View Conversations on the left, Send Messages on the right.
//
// Props
//   conversationId  from /chatting/<conversationId>. Empty text when not given.
//   offerId         from /chatting?offerId=... (set when an offer is accepted).
//   listingId       from /chatting?offerId=...&listingId=...
//   currentUser     the signed-in member.
//
// Calling the Chatting service
//   import { request } from "@/lib/http";
//   const conversations = await request("chatting", "/conversations");
//   The base URL is NEXT_PUBLIC_CHATTING_URL and the JWT is added for you.
// ─────────────────────────────────────────────────────────────────────────────

type ChattingPanelProps = {
  conversationId: string;
  offerId: string;
  listingId: string;
  currentUser: User;
};

export default function ChattingPanel({ conversationId, offerId, listingId }: ChattingPanelProps) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-12 min-h-[520px]">
      <div className="md:col-span-4 border-b md:border-b-0 md:border-r border-line p-4 space-y-3" aria-hidden="true">
        <div className="h-3 w-24 bg-stone" />
        <div className="h-12 border border-dashed border-line" />
        <div className="h-12 border border-dashed border-line" />
        <div className="h-12 border border-dashed border-line" />
      </div>

      <div className="md:col-span-8 flex flex-col items-center justify-center text-center p-8 gap-2">
        <p className="font-display text-xl">Chatting is not connected yet</p>
        <p className="text-xs text-muted max-w-sm">
          This space is reserved for the Chatting service. Conversations start when an offer is accepted.
        </p>
        <div className="mt-3 text-[11px] text-muted font-mono space-y-0.5">
          <div>conversationId: {conversationId || "-"}</div>
          <div>offerId: {offerId || "-"}</div>
          <div>listingId: {listingId || "-"}</div>
        </div>
      </div>
    </div>
  );
}
