import type { Metadata } from "next";
import "./globals.css";
import { Shell } from "@/components/layout/shell";

export const metadata: Metadata = {
  title: "LATENT OS X — AI Cofounder for Startups",
  description:
    "An AI-native operating system that turns Notion into an intelligent digital cofounder: Digital Twin simulations, a Founder Copilot, and a Time Machine for your startup.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="dark">
      <body className="scrollbar-thin antialiased">
        <Shell>{children}</Shell>
      </body>
    </html>
  );
}
