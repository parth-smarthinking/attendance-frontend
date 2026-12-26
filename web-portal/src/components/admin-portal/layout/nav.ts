import {
  LifeBuoy,
  BellRing,
  Building,
  Building2,
  CalendarCheck2,
  CalendarDays,
  ChartLine,
  ClipboardList,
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
  Plane,
  ScanFace,
  Settings,
  ShieldAlert,
  Smartphone,
  Timer,
  Users,
  UsersRound,
  WalletCards,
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
      { href: "/users", label: "Users", icon: Users, roles: ["SUPER_ADMIN", "ADMIN"] },
      { href: "/groups", label: "Groups", icon: UsersRound, roles: ["SUPER_ADMIN", "ADMIN"] },
      { href: "/devices", label: "Devices", icon: Smartphone, roles: ["SUPER_ADMIN", "ADMIN"] },
      { href: "/sites", label: "Sites", icon: MapPin, roles: ["SUPER_ADMIN", "ADMIN"] },
      { href: "/departments", label: "Departments", icon: Building, roles: ["SUPER_ADMIN", "ADMIN"] },
      { href: "/shifts", label: "Shifts", icon: Clock3, roles: ["SUPER_ADMIN", "ADMIN"] },
      { href: "/holidays", label: "Holidays", icon: CalendarDays, roles: ["SUPER_ADMIN", "ADMIN"] },
    ],
  },
  {
    section: "Workflows",
    items: [
      { href: "/live-map", label: "Live map", icon: Radar },
      { href: "/travel-requests", label: "Travel Requests", icon: Plane, roles: ["SUPER_ADMIN", "ADMIN"] },
      { href: "/face-approvals", label: "Face Approvals", icon: ScanFace, roles: ["SUPER_ADMIN", "ADMIN"] },
      { href: "/issues", label: "Reported Issues", icon: LifeBuoy, roles: ["SUPER_ADMIN", "ADMIN"] },
      { href: "/alerts", label: "Alerts", icon: BellRing },
      { href: "/overtime", label: "Overtime", icon: Timer },
    ],
  },
  {
    section: "Leave",
    items: [
      { href: "/leave-requests", label: "Leave Requests", icon: CalendarCheck2, roles: ["SUPER_ADMIN", "ADMIN"] },
      { href: "/leave-balances", label: "Leave Balances", icon: WalletCards, roles: ["SUPER_ADMIN", "ADMIN"] },
      { href: "/leave-types", label: "Leave Types", icon: Layers, roles: ["SUPER_ADMIN", "ADMIN"] },
      { href: "/regularizations", label: "Regularizations", icon: FilePenLine, roles: ["SUPER_ADMIN", "ADMIN"] },
    ],
  },
  {
    section: "Insights",
    items: [
      { href: "/analytics", label: "Analytics", icon: ChartLine, roles: ["SUPER_ADMIN", "ADMIN"] },
      { href: "/reports", label: "Reports", icon: FileBarChart2 },
      { href: "/settings", label: "Settings", icon: Settings, roles: ["SUPER_ADMIN"] },
      { href: "/dev-otps", label: "Login OTPs", icon: KeyRound, roles: ["SUPER_ADMIN"] },
      { href: "/companies", label: "Companies", icon: Building2, roles: ["SUPER_ADMIN"] },
      { href: "/audit-log", label: "Audit Log", icon: History, roles: ["SUPER_ADMIN"] },
    ],
  },
];
