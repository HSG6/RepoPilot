import { useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Menu, Moon, Languages, X } from "lucide-react";
import { RepoPilotLogo } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";
import { useUIStore } from "@/stores/ui";

export function PublicHeader() {
  const { t, i18n } = useTranslation();
  const [open, setOpen] = useState(false);
  const theme = useUIStore((state) => state.theme);
  const setTheme = useUIStore((state) => state.setTheme);
  return (
    <header className="fixed inset-x-0 top-0 z-50 border-b border-border/70 bg-background/85 backdrop-blur-xl">
      <div className="container flex h-16 items-center justify-between">
        <Link to="/" aria-label="RepoPilot home"><RepoPilotLogo /></Link>
        <nav className="hidden items-center gap-7 md:flex" aria-label="Public navigation">
          <a href="/#capabilities" className="text-sm text-muted-foreground transition hover:text-foreground">{t("landing.capabilitiesTitle")}</a>
          <a href="/#health" className="text-sm text-muted-foreground transition hover:text-foreground">{t("landing.healthTitle")}</a>
          <a href="/documentation" className="text-sm text-muted-foreground transition hover:text-foreground">{t("nav.documentation")}</a>
          <a href="https://github.com/HSG6/RepoPilot" target="_blank" rel="noreferrer" className="text-sm text-muted-foreground transition hover:text-foreground">GitHub</a>
        </nav>
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="icon" onClick={() => setTheme(theme === "dark" ? "light" : "dark")} aria-label="Toggle theme">
            {theme === "dark" ? <Moon /> : <Moon />}
          </Button>
          <Button variant="ghost" size="icon" onClick={() => void i18n.changeLanguage(i18n.language === "ar" ? "en" : "ar")} aria-label={t("settings.language")}>
            <Languages />
          </Button>
          <Button asChild size="sm" className="hidden sm:inline-flex"><Link to="/dashboard">{t("landing.primaryCta")}</Link></Button>
          <Button variant="ghost" size="icon" className="md:hidden" onClick={() => setOpen(!open)} aria-label={t("common.menu")}>
            {open ? <X /> : <Menu />}
          </Button>
        </div>
      </div>
      {open && (
        <nav className="border-t border-border bg-card p-4 md:hidden">
          <div className="container flex flex-col gap-3 text-sm">
            <a href="/#capabilities">{t("landing.capabilitiesTitle")}</a>
            <a href="/#health">{t("landing.healthTitle")}</a>
            <Link to="/documentation">{t("nav.documentation")}</Link>
            <Link to="/dashboard">{t("landing.primaryCta")}</Link>
          </div>
        </nav>
      )}
    </header>
  );
}
