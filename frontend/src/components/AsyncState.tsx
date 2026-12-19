import type { ReactNode } from "react";

// Grey boxes shown while listings load.
export function CardGridSkeleton({ count = 6 }: { count?: number }) {
  const boxes = [];
  for (let i = 0; i < count; i++) {
    boxes.push(
      <div key={i} className="border border-line bg-paper">
        <div className="aspect-[4/3] bg-stone animate-pulse" />
        <div className="p-4 space-y-2">
          <div className="h-3 w-1/3 bg-stone animate-pulse" />
          <div className="h-5 w-4/5 bg-stone animate-pulse" />
          <div className="h-3 w-full bg-stone animate-pulse" />
        </div>
      </div>
    );
  }
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6" aria-busy="true" aria-label="Loading">
      {boxes}
    </div>
  );
}

// A single grey block, for pages that are not a grid.
export function BlockSkeleton() {
  return <div className="h-40 bg-stone animate-pulse" aria-busy="true" aria-label="Loading" />;
}

type ErrorBoxProps = {
  error: Error | null;
  onRetry?: () => void;
};

export function ErrorBox({ error, onRetry }: ErrorBoxProps) {
  let message = "Something went wrong.";
  if (error) {
    message = error.message;
  }
  return (
    <div className="border border-clay bg-clay/10 p-5 text-sm flex items-center justify-between gap-4" role="alert">
      <span>{message}</span>
      {onRetry && (
        <button onClick={onRetry} className="px-3 py-1.5 border border-ink text-xs hover:bg-ink hover:text-ivory transition-colors">
          Try again
        </button>
      )}
    </div>
  );
}

type EmptyBoxProps = {
  children: ReactNode;
  action?: ReactNode;
};

export function EmptyBox({ children, action }: EmptyBoxProps) {
  return (
    <div className="border border-line bg-paper p-10 text-center">
      <p className="text-sm text-muted mb-3">{children}</p>
      {action}
    </div>
  );
}
