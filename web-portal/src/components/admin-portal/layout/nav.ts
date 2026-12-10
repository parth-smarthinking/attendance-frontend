import {
  BellRing,
  Building2,
  CalendarCheck2,
  CalendarDays,
  ChartLine,
  ClipboardList,
  CloudCog,
  Clock3,
  Radar,
  FileBarChart2,
  FilePenLine,
  Fingerprint,
  History,
  KeyRound,
  Layers,
  LayoutDashboard,
  MapPin,
  Settings,
  ShieldAlert,
  Smartphone,
  Timer,
  Users,
  WalletCards,
  Webhook,
  type LucideIcon,
} from "lucide-react";

import type { Role } from "@/lib/types";

export interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  roles?: Role[];
}

export const NAV: { section: string; items: NavItem[] }[] = [
  {
    section: "Monitor",
    items: [
      { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
      { href: "/attendance", label: "Attendance", icon: ClipboardList },
      { href: "/punches", label: "Punches", icon: Fingerprint },
      { href: "/blocked-attempts", label: "Blocked Attempts", icon: ShieldAlert },
    ],
  },
  {
    section: "Manage",
    items: [
      { href: "/users", label: "Users", icon: Users, roles: ["SUPER_ADMIN", "ADMIN", "MANAGER"] },
      { href: "/devices", label: "Devices", icon: Smartphone, roles: ["SUPER_ADMIN", "ADMIN"] },
      { href: "/sites", label: "Sites", icon: MapPin, roles: ["SUPER_ADMIN", "ADMIN"] },
      { href: "/shifts", label: "Shifts", icon: Clock3, roles: ["SUPER_ADMIN", "ADMIN"] },
      { href: "/holidays", label: "Holidays", icon: CalendarDays, roles: ["SUPER_ADMIN", "ADMIN"] },
    ],
  },
  {
    section: "Workflows",
    items: [
      { href: "/live-map", label: "Live map", icon: Radar },
      { href: "/alerts", label: "Alerts", icon: BellRing },
      { href: "/overtime", label: "Overtime", icon: Timer },
    ],
  },
  {
    section: "Leave",
    items: [
      { href: "/leave-requests", label: "Leave Requests", icon: CalendarCheck2, roles: ["SUPER_ADMIN", "ADMIN", "MANAGER"] },
      { href: "/leave-balances", label: "Leave Balances", icon: WalletCards, roles: ["SUPER_ADMIN", "ADMIN", "MANAGER"] },
      { href: "/leave-types", label: "Leave Types", icon: Layers, roles: ["SUPER_ADMIN", "ADMIN"] },
      { href: "/regularizations", label: "Regularizations", icon: FilePenLine, roles: ["SUPER_ADMIN", "ADMIN", "MANAGER"] },
    ],
  },
  {
    section: "Insights",
    items: [
      { href: "/analytics", label: "Analytics", icon: ChartLine, roles: ["SUPER_ADMIN", "ADMIN", "MANAGER"] },
      { href: "/reports", label: "Reports", icon: FileBarChart2 },
      { href: "/settings", label: "Settings", icon: Settings, roles: ["SUPER_ADMIN"] },
      { href: "/companies", label: "Companies", icon: Building2, roles: ["SUPER_ADMIN"] },
      { href: "/audit-log", label: "Audit Log", icon: History, roles: ["SUPER_ADMIN", "ADMIN"] },
    ],
  },
  {
    section: "Integrations",
    items: [
      { href: "/integrations/api-keys", label: "API Keys", icon: KeyRound, roles: ["SUPER_ADMIN"] },
      { href: "/integrations/webhooks", label: "Webhooks", icon: Webhook, roles: ["SUPER_ADMIN"] },
      { href: "/hrms-sync", label: "HRMS sync", icon: CloudCog, roles: ["SUPER_ADMIN"] },
    ],
  },
];
