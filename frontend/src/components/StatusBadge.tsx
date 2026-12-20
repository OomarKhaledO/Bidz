const STYLES: Record<string, string> = {
  pending: "bg-amber/15 text-ink border-amber",
  accepted: "bg-emerald/15 text-emerald border-emerald",
  completed: "bg-ink text-ivory border-ink",
  rejected: "bg-clay/15 text-clay border-clay",
  withdrawn: "bg-stone text-muted border-line",
  active: "bg-emerald/15 text-emerald border-emerald",
  sold: "bg-ink text-ivory border-ink",
  removed: "bg-clay/15 text-clay border-clay",
};

export default function StatusBadge({ status }: { status: string }) {
  let style = STYLES["pending"];
  if (STYLES[status]) {
    style = STYLES[status];
  }
  return (
    <span className={"px-2 py-0.5 text-[10px] uppercase tracking-[0.1em] border font-medium " + style}>
      {status}
    </span>
  );
}
