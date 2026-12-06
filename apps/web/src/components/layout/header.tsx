import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Bell, Languages, Menu, Moon, Search, Sun } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { api } from "@/lib/api";
import { initials } from "@/lib/utils";
import { useUIStore } from "@/stores/ui";
import { useAuthStore } from "@/stores/auth";
import { CommandPalette } from "./command-palette";

export function Header() {
  const { t, i18n } = useTranslation();
  const [commandOpen, setCommandOpen] = useState(false);
  const theme = useUIStore((state) => state.theme);
  const setTheme = useUIStore((state) => state.setTheme);
  const setSidebarOpen = useUIStore((state) => state.setSidebarOpen);
  const user = useAuthStore((state) => state.user);
  const { data: notifications } = useQuery({
    queryKey: ["notifications", "count"],
    queryFn: () => api<{ items: Array<{ is_read: boolean }> }>("/notifications?unread_only=true"),
    enabled: Boolean(user),
    refetchInterval: 60_000,
  });

  useEffect(() => {
    const listener = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setCommandOpen((value) => !value);
      }
    };
    window.addEventListener("keydown", listener);
    return () => window.removeEventListener("keydown", listener);
  }, []);

  const toggleLanguage = () => {
    const next = i18n.language === "ar" ? "en" : "ar";
    void i18n.changeLanguage(next);
  };

  return (
    <>
      <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-border bg-background/90 px-4 backdrop-blur-xl sm:px-6 lg:px-8">
        <Button variant="ghost" size="icon" className="lg:hidden" onClick={() => setSidebarOpen(true)} aria-label={t("common.menu")}>
          <Menu />
        </Button>
        <button
          onClick={() => setCommandOpen(true)}
          className="group flex h-10 min-w-0 flex-1 items-center gap-2 rounded-xl border border-border bg-card px-3 text-start text-sm text-muted-foreground shadow-sm transition hover:border-primary/30 sm:max-w-md"
        >
          <Search className="size-4 shrink-0" />
          <span className="truncate">{t("common.globalSearch")}</span>
          <kbd className="ms-auto hidden rounded border border-border bg-muted px-1.5 py-0.5 text-[10px] sm:inline">⌘ K</kbd>
        </button>
        <div className="ms-auto flex items-center gap-1">
          <Button variant="ghost" size="icon" onClick={() => setTheme(theme === "dark" ? "light" : "dark")} aria-label="Toggle theme">
            {theme === "dark" ? <Sun /> : <Moon />}
          </Button>
          <Button variant="ghost" size="icon" onClick={toggleLanguage} aria-label={t("settings.language")}>
            <Languages />
          </Button>
          {user && (
            <Button variant="ghost" size="icon" className="relative" asChild>
              <Link to="/notifications" aria-label={t("nav.notifications")}>
                <Bell />
                {notifications?.items?.length ? (
                  <Badge variant="danger" className="absolute -end-0.5 -top-0.5 h-4 min-w-4 justify-center px-1 text-[9px]">{notifications.items.length}</Badge>
                ) : null}
              </Link>
            </Button>
          )}
          {user ? (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" className="ms-1 h-10 gap-2 px-2">
                  <span className="grid size-8 place-items-center rounded-full bg-primary/10 text-xs font-bold text-primary">
                    {initials(user.name)}
                  </span>
                  <span className="hidden max-w-32 truncate text-sm sm:inline">{user.name}</span>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem asChild><Link to="/settings">{t("nav.settings")}</Link></DropdownMenuItem>
                <DropdownMenuItem asChild><Link to="/workspace">{t("nav.workspace")}</Link></DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            <Button asChild size="sm" className="ms-1"><Link to="/login">{t("auth.loginCta")}</Link></Button>
          )}
        </div>
      </header>
      <CommandPalette open={commandOpen} onOpenChange={setCommandOpen} />
    </>
  );
}
