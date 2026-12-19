// Where the Chatting service's screen is shown for a given offer.
export function chattingLink(offerId: string, listingId: string): string {
  return "/chatting?offerId=" + offerId + "&listingId=" + listingId;
}
