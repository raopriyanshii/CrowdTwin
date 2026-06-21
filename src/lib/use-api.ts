"use client";

import { useEffect, useState } from "react";
import { jsonFetch } from "@/lib/utils";

/** Minimal data-fetching hook (no SWR dependency). */
export function useApi<T>(url: string | null) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!url) return;
    let alive = true;
    setLoading(true);
    jsonFetch<T>(url)
      .then((d) => alive && setData(d))
      .catch((e) => alive && setError(String(e)))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, [url]);

  return { data, error, loading };
}
