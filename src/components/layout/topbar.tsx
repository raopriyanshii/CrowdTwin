"use client";

import { usePathname } from "next/navigation";
import { NAV } from "@/lib/nav";
import { Command, Radio } from "lucide-react";

export function Topbar({ onOpenPalette }: { onOpenPalette: () => void }) {
  const pathname = usePathname();
  const current = NAV.find((n) => n.href === pathname) ?? NAV[0];

  return (
    <header className="sticky top-0 z-30 flex items-center justify-between border-b border-white/10 bg-background/60 px-5 py-3 backdrop-blur-xl">
      <div className="flex items-center gap-3">
        <span
          className="flex h-9 w-9 items-center justify-center rounded-xl"
          style={{ background: `${current.accent}1a`, border: `1px solid ${current.accent}44` }}
        >
          <current.icon className="h-[18px] w-[18px]" style={{ color: current.accent }} />
        </span>
        <div>
          <h1 className="text-sm font-semibold leading-tight">{current.label}</h1>
          <p className="text-[11px] text-muted-foreground">Helix · Sprint 4 → 5 · launch in ~3 weeks</p>
        </div>
      </div>

      <div className="flex items-center gap-3">
        <span className="hidden items-center gap-1.5 rounded-full border border-emerald-400/30 bg-emerald-400/10 px-2.5 py-1 text-[11px] text-emerald-300 sm:flex">
          <Radio className="h-3 w-3 animate-pulse" /> Live
        </span>
        <button
          onClick={onOpenPalette}
          className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-1.5 text-sm text-muted-foreground transition hover:bg-white/[0.08] hover:text-foreground"
        >
          <Command className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Ask the OS</span>
          <kbd className="rounded bg-white/10 px-1.5 py-0.5 text-[10px]">⌘K</kbd>
        </button>
      </div>
    </header>
  );
}
