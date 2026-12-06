import { useTranslation } from "react-i18next";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Blocks, CheckCircle2, PackageCheck, ShieldCheck, Trash2 } from "lucide-react";
import { PageHeader } from "@/components/common/page-header";
import { EmptyState, ErrorState, LoadingState } from "@/components/common/states";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { api } from "@/lib/api";

type Plugin = { key: string; name: string; version: string; description: string; author: string; permissions: string[]; manifest: Record<string, unknown>; installed: boolean; enabled: boolean; installation_id?: string; compatibility?: string };

export function PluginsPage() {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const plugins = useQuery({ queryKey: ["plugins"], queryFn: () => api<{ items: Plugin[]; execution_policy: string }>("/plugins") });
  const install = useMutation({
    mutationFn: (plugin: Plugin) => api("/plugins", { method: "POST", body: { plugin_key: plugin.key, version: plugin.version } }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["plugins"] }),
  });
  const remove = useMutation({
    mutationFn: (plugin: Plugin) => api(`/plugins/${plugin.key}`, { method: "DELETE" }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["plugins"] }),
  });
  return (
    <div className="space-y-7">
      <PageHeader title={t("plugins.title")} description={t("plugins.description")} />
      <Card className="surface border-primary/20 bg-primary/5 p-5"><div className="flex gap-3"><ShieldCheck className="mt-0.5 size-5 shrink-0 text-primary" /><div><p className="text-sm font-semibold">{t("plugins.safety")}</p><p className="mt-1 text-xs leading-5 text-muted-foreground">Manifests are validated against the approved registry. Third-party code is never imported into the core API.</p></div></div></Card>
      {plugins.isLoading ? <LoadingState /> : plugins.error ? <ErrorState error={plugins.error as Error} onRetry={() => void plugins.refetch()} /> : !plugins.data?.items.length ? <EmptyState title={t("common.empty")} /> : <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{plugins.data.items.map((plugin) => <Card key={plugin.key} className="surface-hover flex h-full flex-col p-5"><div className="flex items-start gap-3"><span className="grid size-10 place-items-center rounded-xl bg-primary/10 text-primary"><Blocks className="size-5" /></span><div className="min-w-0 flex-1"><h2 className="font-semibold">{plugin.name}</h2><p className="mt-1 text-xs text-muted-foreground">v{plugin.version} · {plugin.author}</p></div>{plugin.installed && <Badge variant="success"><CheckCircle2 className="size-3" />{t("plugins.installed")}</Badge>}</div><p className="mt-4 text-sm leading-6 text-muted-foreground">{plugin.description}</p><div className="mt-4"><p className="text-xs font-semibold">{t("plugins.permissions")}</p><div className="mt-2 flex flex-wrap gap-1.5">{plugin.permissions.map((permission) => <Badge key={permission} variant="outline">{permission}</Badge>)}</div></div><div className="mt-auto flex items-center gap-2 border-t border-border pt-4"><span className="text-xs text-muted-foreground">API {String(plugin.manifest.api_version ?? "v1")}</span>{plugin.installed ? <Button className="ms-auto" size="sm" variant="outline" onClick={() => remove.mutate(plugin)}><Trash2 />{t("plugins.remove")}</Button> : <Button className="ms-auto" size="sm" onClick={() => install.mutate(plugin)} disabled={install.isPending}><PackageCheck />{t("plugins.install")}</Button>}</div></Card>)}</div>}
    </div>
  );
}
