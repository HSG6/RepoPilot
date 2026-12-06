import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { BellRing, CheckCircle2, Clock3, FileBarChart, Play, Plus, Power, Trash2, Workflow, XCircle } from "lucide-react";
import { PageHeader } from "@/components/common/page-header";
import { EmptyState, ErrorState, LoadingState } from "@/components/common/states";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { api } from "@/lib/api";
import { formatDate } from "@/lib/utils";

type Automation = {
  id: string;
  name: string;
  trigger_type: string;
  trigger_config: Record<string, unknown>;
  conditions: Array<Record<string, unknown>>;
  actions: Array<Record<string, unknown>>;
  enabled: boolean;
  created_at: string;
  updated_at: string;
};
type AutomationRun = { id: string; status: string; started_at?: string; finished_at?: string; error_message?: string; output_data?: Record<string, unknown> };

export function AutomationsPage() {
  const { t } = useTranslation();
  const automations = useQuery({ queryKey: ["automations"], queryFn: () => api<{ items: Automation[] }>("/automations") });
  return (
    <div className="space-y-7">
      <PageHeader title={t("automations.title")} description={t("automations.description")} actions={<Button asChild><Link to="/automations/new"><Plus />{t("automations.new")}</Link></Button>} />
      <Card className="surface border-primary/20 bg-primary/5 p-4 text-sm"><div className="flex gap-3"><Workflow className="mt-0.5 size-5 shrink-0 text-primary" /><p className="leading-6 text-muted-foreground"><strong className="text-foreground">{t("automations.safeNotice")}</strong></p></div></Card>
      {automations.isLoading ? <LoadingState /> : automations.error ? <ErrorState error={automations.error as Error} onRetry={() => void automations.refetch()} /> : !automations.data?.items.length ? <EmptyState title={t("common.empty")} description={t("automations.description")} action={<Button asChild><Link to="/automations/new">{t("automations.new")}</Link></Button>} /> : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{automations.data.items.map((automation) => <Card key={automation.id} className="surface-hover p-5"><div className="flex items-start gap-3"><span className="grid size-10 place-items-center rounded-xl bg-primary/10 text-primary"><Workflow className="size-5" /></span><div className="min-w-0 flex-1"><Link to={`/automations/${automation.id}`} className="font-semibold hover:text-primary">{automation.name}</Link><p className="mt-1 text-xs text-muted-foreground">{automation.trigger_type}</p></div><Badge variant={automation.enabled ? "success" : "secondary"}>{automation.enabled ? t("common.enabled") : t("common.disabled")}</Badge></div><div className="mt-5 flex flex-wrap gap-2">{automation.actions.map((action, index) => <Badge key={`${String(action.type)}-${index}`} variant="outline">{String(action.type)}</Badge>)}</div><div className="mt-5 flex items-center gap-2 border-t border-border pt-4"><Button size="sm" variant="outline" asChild><Link to={`/automations/${automation.id}`}>{t("common.edit")}</Link></Button><span className="ms-auto text-xs text-muted-foreground">{formatDate(automation.updated_at)}</span></div></Card>)}</div>
      )}
    </div>
  );
}

export function AutomationEditorPage() {
  const { id = "new" } = useParams();
  const { t } = useTranslation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const isNew = id === "new";
  const [name, setName] = useState("");
  const [trigger, setTrigger] = useState("issue_opened");
  const [repository, setRepository] = useState("");
  const [notification, setNotification] = useState(true);
  const [report, setReport] = useState(false);
  const [enabled, setEnabled] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const details = useQuery({
    queryKey: ["automation", id],
    queryFn: () => api<{ automation: Automation; runs: AutomationRun[] }>(`/automations/${id}`),
    enabled: !isNew,
  });
  useEffect(() => {
    if (!details.data) return;
    const automation = details.data.automation;
    setName(automation.name);
    setTrigger(automation.trigger_type);
    setRepository(String(automation.trigger_config?.repository_full_name ?? ""));
    setNotification(automation.actions.some((action) => action.type === "create_notification"));
    setReport(automation.actions.some((action) => action.type === "generate_report"));
    setEnabled(automation.enabled);
  }, [details.data]);
  const actions = [notification && { type: "create_notification", title: name, body: `RepoPilot detected a ${trigger.replaceAll("_", " ")} event.` }, report && { type: "generate_report" }].filter(Boolean) as Array<Record<string, unknown>>;
  const save = useMutation({
    mutationFn: () => isNew ? api<{ automation: Automation }>("/automations", { method: "POST", body: { name, trigger_type: trigger, trigger_config: { repository_full_name: repository }, conditions: [], actions, enabled } }) : api<{ automation: Automation }>(`/automations/${id}`, { method: "PATCH", body: { name, trigger_config: { repository_full_name: repository }, actions, enabled } }),
    onSuccess: async (response) => { await queryClient.invalidateQueries({ queryKey: ["automations"] }); navigate(`/automations/${response.automation.id}`); },
    onError: (mutationError: Error) => setError(mutationError.message),
  });
  const run = useMutation({
    mutationFn: () => api(`/automations/${id}/run`, { method: "POST" }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["automation", id] }),
  });
  const remove = useMutation({
    mutationFn: () => api(`/automations/${id}`, { method: "DELETE" }),
    onSuccess: async () => { await queryClient.invalidateQueries({ queryKey: ["automations"] }); navigate("/automations"); },
  });

  return (
    <div className="space-y-7">
      <PageHeader title={isNew ? t("automations.new") : name || t("automations.new")} description={t("automations.description")} />
      <div className="grid gap-6 xl:grid-cols-[1fr_22rem]">
        <Card className="surface p-6">
          <div className="space-y-5">
            <label className="block text-sm font-medium">{t("common.name")}<Input value={name} onChange={(event) => setName(event.target.value)} className="mt-2" minLength={2} required /></label>
            <label className="block text-sm font-medium">{t("automations.trigger")}<Select value={trigger} onChange={(event) => setTrigger(event.target.value)} className="mt-2" disabled={!isNew}><option value="issue_opened">Issue opened</option><option value="pull_request_opened">Pull request opened</option><option value="release_published">Release published</option><option value="weekly_report">Weekly report</option><option value="stale_issue_scan">Stale issue scan</option></Select></label>
            <label className="block text-sm font-medium">Repository full name<input value={repository} onChange={(event) => setRepository(event.target.value)} placeholder="owner/repository" className="mt-2 h-10 w-full rounded-lg border border-input bg-background px-3 text-sm" /></label>
            <fieldset><legend className="text-sm font-medium">{t("automations.actions")}</legend><div className="mt-3 space-y-3"><label className="flex items-center gap-3 rounded-xl border border-border p-4 text-sm"><input type="checkbox" checked={notification} onChange={(event) => setNotification(event.target.checked)} className="size-4 accent-[#256B50]" /><BellRing className="size-4 text-primary" />Create notification</label><label className="flex items-center gap-3 rounded-xl border border-border p-4 text-sm"><input type="checkbox" checked={report} onChange={(event) => setReport(event.target.checked)} className="size-4 accent-[#256B50]" /><FileBarChart className="size-4 text-primary" />Generate report</label></div></fieldset>
            <label className="flex items-center justify-between rounded-xl border border-border p-4 text-sm"><span className="flex items-center gap-3"><Power className="size-4 text-primary" />{t("common.enabled")}</span><input type="checkbox" checked={enabled} onChange={(event) => setEnabled(event.target.checked)} className="size-4 accent-[#256B50]" /></label>
            {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
            <div className="flex gap-2"><Button onClick={() => save.mutate()} disabled={!name || save.isPending}>{save.isPending ? t("common.saving") : t("common.save")}</Button>{!isNew && <Button variant="outline" onClick={() => run.mutate()} disabled={!enabled || run.isPending}><Play />{t("automations.runNow")}</Button>}</div>
          </div>
        </Card>
        <div className="space-y-6">
          <Card className="surface p-5"><h2 className="font-semibold">{t("automations.runs")}</h2>{!isNew && details.isLoading ? <LoadingState cards={1} /> : !details.data?.runs?.length ? <p className="mt-4 text-sm text-muted-foreground">{t("automations.noRuns")}</p> : <div className="mt-4 space-y-3">{details.data.runs.map((item) => <div key={item.id} className="flex items-start gap-3 rounded-lg bg-muted p-3"><span className={`mt-0.5 ${item.status === "completed" ? "text-success" : item.status === "failed" ? "text-destructive" : "text-muted-foreground"}`}>{item.status === "completed" ? <CheckCircle2 className="size-4" /> : item.status === "failed" ? <XCircle className="size-4" /> : <Clock3 className="size-4" />}</span><div><p className="text-sm font-medium">{item.status}</p><p className="mt-0.5 text-xs text-muted-foreground">{formatDate(item.finished_at || item.started_at)}</p>{item.error_message && <p className="mt-1 text-xs text-destructive">{item.error_message}</p>}</div></div>)}</div>}</Card>
          {!isNew && <Button variant="destructive" onClick={() => remove.mutate()}><Trash2 />{t("common.delete")}</Button>}
        </div>
      </div>
    </div>
  );
}
