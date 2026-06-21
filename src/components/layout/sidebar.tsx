"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { NAV } from "@/lib/nav";
import { cn } from "@/lib/utils";
import { Hexagon } from "lucide-react";

export function Sidebar() {
  const pathname = usePathname();
  return (
    <aside className="hidden w-64 shrink-0 flex-col gap-1 border-r border-white/10 bg-black/20 px-3 py-5 backdrop-blur-xl lg:flex">
      <Link href="/" className="mb-6 flex items-center gap-2.5 px-2">
        <div className="relative">
          <Hexagon className="h-8 w-8 text-neon-cyan" strokeWidth={1.5} />
          <span className="absolute inset-0 animate-pulse-glow text-neon-violet">
            <Hexagon className="h-8 w-8" strokeWidth={1.5} />
          </span>
        </div>
        <div className="leading-tight">
          <div className="text-sm font-bold tracking-wide text-gradient">LATENT OS X</div>
          <div className="text-[10px] uppercase tracking-[0.2em] text-muted-foreground">AI Cofounder</div>
        </div>
      </Link>

      <nav className="flex flex-col gap-1">
        {NAV.map((item) => {
          const active = pathname === item.href;
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-all",
                active
                  ? "bg-white/[0.07] text-foreground shadow-[inset_0_1px_0_0_rgba(255,255,255,0.08)]"
                  : "text-muted-foreground hover:bg-white/[0.04] hover:text-foreground"
              )}
            >
              <Icon
                className="h-[18px] w-[18px] transition-transform group-hover:scale-110"
                style={{ color: active ? item.accent : undefined }}
              />
              <span className="font-medium">{item.label}</span>
              {active && (
                <span
                  className="ml-auto h-1.5 w-1.5 rounded-full"
                  style={{ background: item.accent, boxShadow: `0 0 8px ${item.accent}` }}
                />
              )}
            </Link>
          );
        })}
      </nav>

      <div className="mt-auto px-2 pt-4 text-[10px] text-muted-foreground">
        <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3">
          <div className="font-medium text-foreground/80">Press ⌘K</div>
          <div className="mt-0.5">Open the command palette to ask anything.</div>
        </div>
      </div>
    </aside>
  );
}
