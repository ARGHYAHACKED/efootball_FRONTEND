import {
  Activity, BadgeIndianRupee, BarChart3, Bell, ClipboardCheck, CreditCard, FileClock, Flag, Gamepad2, Gavel, Gift, GitBranch,
  HeartPulse, Home, KeyRound, LayoutDashboard, ListChecks, MessagesSquare, Percent, ReceiptIndianRupee, Settings, Shield,
  ShieldCheck, Swords, Trophy, Undo2, User, UserCog, Users, Wallet,
} from "lucide-react";
import type { ReactNode } from "react";
import type { Role } from "@kickoff/shared";

export interface NavItem {
  href: string;
  label: string;
  icon: ReactNode;
  /** Highlight for nested routes too (default true). */
  prefix?: boolean;
}
export interface NavSection {
  title?: string;
  items: NavItem[];
}

const i = (Icon: typeof Home) => <Icon className="size-[18px]" strokeWidth={1.8} />;

export const PLAYER_NAV: NavSection[] = [
  {
    items: [
      { href: "/app/dashboard", label: "Dashboard", icon: i(Home) },
      { href: "/app/rooms", label: "Match Rooms", icon: i(Gamepad2) },
      { href: "/app/matches", label: "My Matches", icon: i(Swords) },
      { href: "/app/tournaments", label: "Tournaments", icon: i(Trophy) },
      { href: "/app/my-tournaments", label: "My Tournaments", icon: i(ListChecks) },
      { href: "/app/leaderboard", label: "Leaderboard", icon: i(BarChart3) },
    ],
  },
  {
    title: "Social",
    items: [
      { href: "/app/community", label: "Community", icon: i(MessagesSquare) },
      { href: "/app/friends", label: "Friends", icon: i(Users) },
      { href: "/app/notifications", label: "Notifications", icon: i(Bell) },
    ],
  },
  {
    title: "Account",
    items: [
      { href: "/app/profile", label: "Profile", icon: i(User) },
      { href: "/app/payments", label: "Payments", icon: i(Wallet) },
      { href: "/app/settings", label: "Settings", icon: i(Settings) },
    ],
  },
];

export const ORGANIZER_NAV: NavSection[] = [
  {
    items: [
      { href: "/organizer/dashboard", label: "Overview", icon: i(LayoutDashboard) },
      { href: "/organizer/tournaments", label: "Tournaments", icon: i(Trophy) },
      { href: "/organizer/participants", label: "Participants", icon: i(Users) },
      { href: "/organizer/brackets", label: "Brackets", icon: i(GitBranch) },
      { href: "/organizer/matches", label: "Match Schedule", icon: i(Swords) },
      { href: "/organizer/results", label: "Results", icon: i(ClipboardCheck) },
      { href: "/organizer/financial-reports", label: "Financial Reports", icon: i(ReceiptIndianRupee) },
    ],
  },
];

export const ADMIN_NAV: NavSection[] = [
  {
    items: [
      { href: "/admin/dashboard", label: "Overview", icon: i(LayoutDashboard) },
      { href: "/admin/analytics", label: "Analytics", icon: i(BarChart3) },
    ],
  },
  {
    title: "People",
    items: [
      { href: "/admin/players", label: "Players", icon: i(Users) },
      { href: "/admin/organizers", label: "Organizers", icon: i(UserCog) },
    ],
  },
  {
    title: "Competition",
    items: [
      { href: "/admin/tournaments", label: "Tournaments", icon: i(Trophy) },
      { href: "/admin/rooms", label: "Rooms", icon: i(Gamepad2) },
      { href: "/admin/matches", label: "Matches", icon: i(Swords) },
      { href: "/admin/disputes", label: "Disputes", icon: i(Gavel) },
    ],
  },
  {
    title: "Money",
    items: [
      { href: "/admin/payments", label: "Transactions", icon: i(CreditCard) },
      { href: "/admin/refunds", label: "Refunds", icon: i(Undo2) },
      { href: "/admin/prizes", label: "Prize Payouts", icon: i(Gift) },
    ],
  },
  {
    title: "Trust & Safety",
    items: [
      { href: "/admin/reports", label: "Reports", icon: i(Flag) },
      { href: "/admin/community", label: "Moderation", icon: i(Shield) },
    ],
  },
  {
    title: "Account",
    items: [
      { href: "/admin/notifications", label: "Notifications", icon: i(Bell) },
      { href: "/admin/account", label: "Account & Security", icon: i(User) },
    ],
  },
];

export const SUPER_ADMIN_NAV: NavSection[] = [
  {
    items: [
      { href: "/super-admin/dashboard", label: "Platform Overview", icon: i(LayoutDashboard) },
      { href: "/super-admin/analytics", label: "Financial Analytics", icon: i(BadgeIndianRupee) },
    ],
  },
  {
    title: "Access",
    items: [
      { href: "/super-admin/admins", label: "Admins", icon: i(ShieldCheck) },
      { href: "/super-admin/permissions", label: "Roles & Permissions", icon: i(KeyRound) },
    ],
  },
  {
    title: "Configuration",
    items: [
      { href: "/super-admin/settings", label: "Platform Settings", icon: i(Settings) },
      { href: "/super-admin/payments", label: "Payment Gateway", icon: i(CreditCard) },
      { href: "/super-admin/commissions", label: "Commission", icon: i(Percent) },
    ],
  },
  {
    title: "Security",
    items: [
      { href: "/super-admin/audit-logs", label: "Audit Logs", icon: i(FileClock) },
      { href: "/super-admin/system-health", label: "System Health", icon: i(HeartPulse) },
    ],
  },
  {
    title: "Account",
    items: [
      { href: "/super-admin/notifications", label: "Notifications", icon: i(Bell) },
      { href: "/super-admin/account", label: "Account & Security", icon: i(User) },
    ],
  },
];

export const WORKSPACES: { role: Role; label: string; href: string; icon: ReactNode }[] = [
  { role: "player", label: "Player", href: "/app/dashboard", icon: i(Gamepad2) },
  { role: "organizer", label: "Organizer", href: "/organizer/dashboard", icon: i(Trophy) },
  { role: "admin", label: "Admin", href: "/admin/dashboard", icon: i(Shield) },
  { role: "super_admin", label: "Super Admin", href: "/super-admin/dashboard", icon: i(Activity) },
];

/**
 * Which workspaces each role may open. Staff accounts are not players: admins and super admins
 * never see the player area. Organizers also play, so they keep it. The API enforces the same rules.
 */
export const WORKSPACE_ACCESS: Record<Role, Role[]> = {
  player: ["player"],
  organizer: ["player", "organizer"],
  admin: ["admin"],
  super_admin: ["super_admin", "admin"],
};

/** Where a role's account pages (profile, settings, notifications) live. */
export function accountLinks(role: Role) {
  if (role === "super_admin") return { profile: null, settings: "/super-admin/account", notifications: "/super-admin/notifications" };
  if (role === "admin") return { profile: null, settings: "/admin/account", notifications: "/admin/notifications" };
  return { profile: "/app/profile", settings: "/app/settings", notifications: "/app/notifications" };
}
