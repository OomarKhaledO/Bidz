import type { Condition } from "@/types";

export const CATEGORIES: string[] = [
  "All",
  "Cameras & Optics",
  "Furniture & Objects",
  "Audio & Hi-Fi",
  "Books & Print",
  "Ceramics",
  "Watches & Tools",
];

export const CONDITIONS: Condition[] = ["New / Unused", "Like New", "Very Good", "Good", "Fair"];

export const DISTRICTS: string[] = ["Zamalek", "Maadi", "Heliopolis", "Nasr City"];

export const OFFER_STAKE = 1; // credits staked per offer (balance service enforces it)
export const DEAL_BONUS = 2; // credits each side earns when a deal completes
export const WELCOME_CREDITS = 10;
export const MAX_PRICE = 2000;
