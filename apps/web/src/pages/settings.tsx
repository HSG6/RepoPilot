import { useEffect } from "react";
import { useTranslation } from "react-i18next";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Github, Languages, LogOut, Moon, ShieldCheck, Sun } from "lucide-react";
import { PageHeader } from "@/components/common/page-header";
import { LoadingState } from "@/components/common/states";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { api } from "@/lib/api";
import { useUIStore } from "@/stores/ui";
import { useAuthStore } from "@/stores/auth";

type Settings = { theme: "light" | "dark" | "system"; locale: "en" | "ar"; default_date_range: string; notifications_enabled: boolean; ai_consent_required: boolean };

export function SettingsPage() {
  const { t, i18n } = useTranslation();
  const queryClient = useQueryClient();
  const theme = useUIStore((state) => state.theme);
  const setTheme = useUIStore((state) => state.setTheme);
  const user = useAuthStore((state) => state.user);
  const setUser = useAuthStore((state) => state.setUser);
  const settings = useQuery({ queryKey: ["settings"], queryFn: () => api<{ settings: Settings }>("/settings") });
  useEffect(() => {
    if (!settings.data) return;
    setTheme(settings.data.settings.theme);
    void i18n.changeLanguage(settings.data.settings.locale);
  }, [settings.data, setTheme, i18n]);
  const update = useMutation({
    mutationFn: (payload: Partial<Settings>) => api("/settings", { method: "PATCH", body: payload }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["settings"] }),
  });
  const disconnect = useMutation({
    mutationFn: () => api("/auth/logout", { method: "POST" }),
    onSuccess: () => { setUser(null); window.location.assign("/login"); },
  });
  if (settings.isLoading) return <LoadingState />;
  const value = settings.data?.settings;
  return (
    <div className="space-y-7">
      <PageHeader title={t("settings.title")} description={t("settings.description")} />
      <div className="grid gap-6 xl:grid-cols-2">
        <Card className="surface p-6"><h2 className="flex items-center gap-2 font-semibold"><Sun className="size-4 text-primary" />{t("settings.appearance")}</h2><label className="mt-5 block text-sm font-medium">{t("settings.theme")}<Select value={theme} onChange={(event) => { const next = event.target.value as Settings["theme"]; setTheme(next); update.mutate({ theme: next }); }} className="mt-2"><option value="light">{t("settings.light")}</option><option value="dark">{t("settings.dark")}</option><option value="system">{t("settings.system")}</option></Select></label><p className="mt-3 flex items-center gap-2 text-xs text-muted-foreground"><Moon className="size-3.5" />Theme preferences are stored locally and synchronized to your account when connected.</p></Card>
        <Card className="surface p-6"><h2 className="flex items-center gap-2 font-semibold"><Languages className="size-4 text-primary" />{t("settings.language")}</h2><Select value={i18n.language.startsWith("ar") ? "ar" : "en"} onChange={(event) => { const next = event.target.value as "en" | "ar"; void i18n.changeLanguage(next); update.mutate({ locale: next }); }} className="mt-5"><option value="en">English</option><option value="ar">العربية</option></Select><p className="mt-3 text-xs leading-5 text-muted-foreground">Arabic switches the complete interface to right-to-left layout with localized dates and numbers.</p></Card>
        <Card className="surface p-6"><h2 className="flex items-center gap-2 font-semibold"><ShieldCheck className="size-4 text-primary" />{t("settings.aiConsent")}</h2><label className="mt-5 flex items-center gap-3 text-sm"><input type="checkbox" checked={value?.ai_consent_required ?? true} onChange={(event) => update.mutate({ ai_consent_required: event.target.checked })} className="size-4 accent-[#256B50]" />Require explicit consent for private repository content</label></Card>
        <Card className="surface p-6"><h2 className="flex items-center gap-2 font-semibold"><Github className="size-4 text-primary" />{t("settings.github")}</h2><div className="mt-5 flex items-center gap-3"><span className="grid size-10 place-items-center rounded-full bg-primary/10 text-primary"><Github className="size-5" /></span><div className="min-w-0 flex-1"><p className="text-sm font-medium">{user?.name}</p><p className="truncate text-xs text-muted-foreground">{user?.email || user?.scopes.join(" ")}</p></div><Badge variant="success">{t("settings.connected")}</Badge></div><p className="mt-4 text-xs leading-5 text-muted-foreground">{t("settings.disconnectWarning")}</p><Button variant="destructive" className="mt-4" onClick={() => disconnect.mutate()} disabled={disconnect.isPending}><LogOut />{t("settings.disconnect")}</Button></Card>
      </div>
    </div>
  );
}
