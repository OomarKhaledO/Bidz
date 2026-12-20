export function money(amount: number): string {
  return "$" + Number(amount).toLocaleString("en-US");
}

export function timeAgo(iso: string): string {
  const seconds = (Date.now() - new Date(iso).getTime()) / 1000;

  if (seconds < 60) {
    return "Just now";
  }
  if (seconds < 3600) {
    return Math.floor(seconds / 60) + "m ago";
  }
  if (seconds < 86400) {
    return Math.floor(seconds / 3600) + "h ago";
  }
  return Math.floor(seconds / 86400) + "d ago";
}

// A clock time like "14:05:09 UTC". The server pages use it to show when they were made.
export function clockTime(date: Date): string {
  return date.toISOString().slice(11, 19) + " UTC";
}
