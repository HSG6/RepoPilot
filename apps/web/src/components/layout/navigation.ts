import {
  Bot,
  Boxes,
  FileBarChart,
  GitPullRequest,
  HeartHandshake,
  LayoutDashboard,
  Library,
  PackageSearch,
  Plug,
  Settings,
  Sparkles,
  Users,
  Wrench,
  type LucideIcon,
} from "lucide-react";

export type NavItem = {
  to: string;
  labelKey: string;
  icon: LucideIcon;
};

export const primaryNavigation: NavItem[] = [
  { to: "/dashboard", labelKey: "nav.overview", icon: LayoutDashboard },
  { to: "/repositories", labelKey: "nav.repositories", icon: Boxes },
  { to: "/issues", labelKey: "nav.issues", icon: GitPullRequest },
  { to: "/pull-requests", labelKey: "nav.pullRequests", icon: GitPullRequest },
  { to: "/contributors", labelKey: "nav.contributors", icon: Users },
  { to: "/discovery", labelKey: "nav.discovery", icon: PackageSearch },
];

export const secondaryNavigation: NavItem[] = [
  { to: "/automations", labelKey: "nav.automations", icon: Sparkles },
  { to: "/assistant", labelKey: "nav.aiAssistant", icon: Bot },
  { to: "/reports", labelKey: "nav.reports", icon: FileBarChart },
  { to: "/toolkit", labelKey: "nav.toolkit", icon: Wrench },
  { to: "/plugins", labelKey: "nav.plugins", icon: Plug },
  { to: "/workspace", labelKey: "nav.workspace", icon: HeartHandshake },
];

export const utilityNavigation: NavItem[] = [
  { to: "/documentation", labelKey: "nav.documentation", icon: Library },
  { to: "/settings", labelKey: "nav.settings", icon: Settings },
];
