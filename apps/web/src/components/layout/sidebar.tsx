import { NavLink } from "react-router-dom";
import { motion } from "framer-motion";
import { useTranslation } from "react-i18next";
import { X } from "lucide-react";
import { RepoPilotLogo } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useUIStore } from "@/stores/ui";
import { primaryNavigation, secondaryNavigation, utilityNavigation } from "./navigation";

function NavigationLink({ item, onNavigate }: { item: (typeof primaryNavigation)[number]; onNavigate?: () => void }) {
  const { t } = useTranslation();
  const Icon = item.icon;
  return (
    <NavLink
      to={item.to}
      onClick={onNavigate}
      className={({ isActive }) =>
        cn(
          "group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors",
          isActive ? "bg-primary/10 text-primary" : "text-muted-foreground hover:bg-muted hover:text-foreground",
        )
      }
    >
      {({ isActive }) => (
        <>
          {isActive && <motion.span layoutId="active-nav" className="absolute inset-y-2 start-0 w-0.5 rounded-full bg-primary" />}
          <Icon className="size-[18px]" aria-hidden="true" />
          <span>{t(item.labelKey)}</span>
        </>
      )}
    </NavLink>
  );
}

export function Sidebar() {
  const { t } = useTranslation();
  const open = useUIStore((state) => state.sidebarOpen);
  const setOpen = useUIStore((state) => state.setSidebarOpen);
  return (
    <>
      <div
        className={cn("fixed inset-0 z-40 bg-foreground/25 backdrop-blur-[1px] transition-opacity lg:hidden", open ? "opacity-100" : "pointer-events-none opacity-0")}
        onClick={() => setOpen(false)}
        aria-hidden="true"
      />
      <aside
        className={cn(
          "fixed inset-y-0 start-0 z-50 flex w-[272px] flex-col border-e border-border bg-card transition-transform duration-300 lg:translate-x-0 rtl:translate-x-0",
          open ? "translate-x-0" : "ltr:-translate-x-full rtl:translate-x-full",
        )}
      >
        <div className="flex h-16 items-center justify-between px-5">
          <RepoPilotLogo />
          <Button className="lg:hidden" variant="ghost" size="icon" onClick={() => setOpen(false)} aria-label={t("common.close")}>
            <X />
          </Button>
        </div>
        <nav className="scrollbar-thin flex-1 overflow-y-auto px-3 pb-5 pt-3" aria-label="Primary navigation">
          <div className="space-y-1">
            {primaryNavigation.map((item) => <NavigationLink key={item.to} item={item} onNavigate={() => setOpen(false)} />)}
          </div>
          <div className="my-5 border-t border-border" />
          <div className="space-y-1">
            {secondaryNavigation.map((item) => <NavigationLink key={item.to} item={item} onNavigate={() => setOpen(false)} />)}
          </div>
          <div className="my-5 border-t border-border" />
          <div className="space-y-1">
            {utilityNavigation.map((item) => <NavigationLink key={item.to} item={item} onNavigate={() => setOpen(false)} />)}
          </div>
        </nav>
        <div className="border-t border-border p-4">
          <a
            href="https://github.com/HSG6/RepoPilot"
            target="_blank"
            rel="noreferrer"
            className="block rounded-xl border border-border bg-background p-3 text-xs leading-5 text-muted-foreground transition hover:border-primary/30 hover:text-foreground"
          >
            <span className="font-semibold text-foreground">RepoPilot 0.1</span>
            <br />
            {t("common.notAffiliated")}
          </a>
        </div>
      </aside>
    </>
  );
}
