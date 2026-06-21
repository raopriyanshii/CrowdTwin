import {
  Activity,
  Brain,
  Clock,
  Command,
  GitBranch,
  Heart,
  LayoutDashboard,
  Sparkles,
  TriangleAlert,
} from "lucide-react";

export const NAV = [
  { href: "/", label: "Command Center", icon: LayoutDashboard, accent: "#22d3ee" },
  { href: "/digital-twin", label: "Digital Twin", icon: Activity, accent: "#a855f7" },
  { href: "/ai-founder", label: "AI Founder", icon: Sparkles, accent: "#ec4899" },
  { href: "/timeline", label: "Time Machine", icon: Clock, accent: "#fbbf24" },
  { href: "/risk-map", label: "Risk Map", icon: TriangleAlert, accent: "#fb7185" },
  { href: "/team-health", label: "Team Health", icon: Heart, accent: "#a3e635" },
  { href: "/knowledge-graph", label: "Knowledge Graph", icon: Brain, accent: "#22d3ee" },
  { href: "/sprint-intelligence", label: "Sprint Intelligence", icon: GitBranch, accent: "#a855f7" },
] as const;

export const PALETTE_HINT = Command;
