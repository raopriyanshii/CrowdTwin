"use client";

import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import type { ReactNode } from "react";

interface GlassCardProps {
  children: ReactNode;
  className?: string;
  strong?: boolean;
  /** Stagger index for entrance animation. */
  delay?: number;
  glow?: string;
}

export function GlassCard({ children, className, strong, delay = 0, glow }: GlassCardProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, delay, ease: [0.16, 1, 0.3, 1] }}
      className={cn(
        "relative rounded-2xl p-5",
        strong ? "glass-strong" : "glass",
        className
      )}
      style={glow ? { boxShadow: `0 0 0 1px ${glow}22, 0 18px 50px -24px ${glow}55` } : undefined}
    >
      {children}
    </motion.div>
  );
}

export function CardTitle({
  children,
  icon,
  action,
}: {
  children: ReactNode;
  icon?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="mb-4 flex items-center justify-between gap-3">
      <div className="flex items-center gap-2.5">
        {icon && <span className="text-neon-cyan">{icon}</span>}
        <h3 className="text-sm font-semibold tracking-wide text-foreground/90">{children}</h3>
      </div>
      {action}
    </div>
  );
}
