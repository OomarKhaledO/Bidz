"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { DependencyList } from "react";

// Runs an api call and keeps track of data, loading and error.
// Call reload() to run it again (for example after the user changes something).
export function useAsync<T>(task: () => Promise<T>, deps: DependencyList) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<Error | null>(null);
  const [loading, setLoading] = useState(true);
  const alive = useRef(true);

  // Stops us from updating state after the page was closed.
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  const reload = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await task();
      if (alive.current) {
        setData(result);
      }
    } catch (err) {
      if (alive.current) {
        if (err instanceof Error) {
          setError(err);
        } else {
          setError(new Error("Something went wrong."));
        }
      }
    }
    if (alive.current) {
      setLoading(false);
    }
  }, deps);

  useEffect(() => {
    reload();
  }, [reload]);

  return { data: data, error: error, loading: loading, reload: reload };
}
