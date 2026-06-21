import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/** SWR-free tiny fetcher for client components. */
export async function jsonFetch<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: { "Content-Type": "application/json", ...(init?.headers ?? {}) },
  });
  if (!res.ok) throw new Error(`Request failed: ${res.status}`);
  return (await res.json()) as T;
}

export function severityColor(sev: string): string {
  switch (sev) {
    case "critical":
      return "#fb7185";
    case "high":
      return "#fbbf24";
    case "medium":
      return "#22d3ee";
    default:
      return "#a3e635";
  }
}

export function healthColor(score: number): string {
  if (score >= 75) return "#a3e635";
  if (score >= 55) return "#fbbf24";
  if (score >= 35) return "#fb923c";
  return "#fb7185";
}
