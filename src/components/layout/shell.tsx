"use client";

import { useEffect, useState, type ReactNode } from "react";
import { Sidebar } from "@/components/layout/sidebar";
import { Topbar } from "@/components/layout/topbar";
import { CommandPalette } from "@/components/command-palette";

export function Shell({ children }: { children: ReactNode }) {
  const [paletteKey, setPaletteKey] = useState(0);

  // Programmatically open the palette by dispatching ⌘K.
  const openPalette = () => {
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "k", metaKey: true }));
    setPaletteKey((k) => k + 1);
  };

  return (
    <div className="latent-aurora flex min-h-screen">
      <Sidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar onOpenPalette={openPalette} />
        <main className="grid-noise flex-1 overflow-x-hidden px-4 py-6 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-7xl">{children}</div>
        </main>
      </div>
      <CommandPalette key={paletteKey} />
    </div>
  );
}
