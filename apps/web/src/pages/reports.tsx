import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Download, FileBarChart, FileJson, FileText, Plus, Share2 } from "lucide-react";
import { PageHeader } from "@/components/common/page-header";
import { EmptyState, ErrorState, LoadingState } from "@/components/common/states";
import { DataFreshness } from "@/components/common/freshness";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { api } from "@/lib/api";
import { formatDate } from "@/lib/utils";

type Report = {
  id: string;
  title: string;
  report_type: string;
  repository_full_name?: string;
  period_start?: string;
  period_end?: string;
  created_at: string;
  status: string;
  is_shared: boolean;
  data: Record<string, unknown>;
};

export function ReportsPage() {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const reports = useQuery({ queryKey: ["reports"], queryFn: () => api<{ items: Report[] }>("/reports") });
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("Repository overview report");
  const [type, setType] = useState("repository_overview");
  const [repository, setRepository] = useState("");
  const [shared, setShared] = useState(false);
  const create = useMutation({
    mutationFn: () => api<{ report: Report }>("/reports", { method: "POST", body: { title, report_type: type, repository_full_name: repository, is_shared: shared } }),
    onSuccess: async () => { setOpen(false); await queryClient.invalidateQueries({ queryKey: ["reports"] }); },
  });
  return (
    <div className="space-y-7">
      <PageHeader title={t("reports.title")} description={t("reports.description")} actions={<Dialog open={open} onOpenChange={setOpen}><DialogTrigger asChild><Button><Plus />{t("reports.new")}</Button></DialogTrigger><DialogContent><DialogHeader><DialogTitle>{t("reports.new")}</DialogTitle><DialogDescription>{t("reports.dataSources")}: GitHub REST API</DialogDescription></DialogHeader><form onSubmit={(event) => { event.preventDefault(); create.mutate(); }} className="space-y-4"><label className="block text-sm font-medium">{t("common.name")}<Input value={title} onChange={(event) => setTitle(event.target.value)} className="mt-2" required /></label><label className="block text-sm font-medium">{t("reports.type")}<Select value={type} onChange={(event) => setType(event.target.value)} className="mt-2"><option value="repository_overview">Repository overview</option><option value="weekly_activity">Weekly activity</option><option value="contributors">Contributors</option><option value="issues">Issues</option><option value="pull_requests">Pull requests</option><option value="releases">Releases</option><option value="health">Health assessment</option></Select></label><label className="block text-sm font-medium">Repository<input value={repository} onChange={(event) => setRepository(event.target.value)} placeholder="owner/repository" className="mt-2 h-10 w-full rounded-lg border border-input bg-background px-3 text-sm" required /></label><label className="flex items-center gap-3 text-sm"><input type="checkbox" checked={shared} onChange={(event) => setShared(event.target.checked)} className="size-4 accent-[#256B50]" />{t("reports.shared")}</label>{create.error && <p className="text-sm text-destructive">{create.error.message}</p>}<DialogFooter><Button type="submit" disabled={create.isPending}>{create.isPending ? t("common.saving") : t("common.submit")}</Button></DialogFooter></form></DialogContent></Dialog>} />
      {reports.isLoading ? <LoadingState /> : reports.error ? <ErrorState error={reports.error as Error} onRetry={() => void reports.refetch()} /> : !reports.data?.items.length ? <EmptyState title={t("common.empty")} description={t("reports.description")} /> : <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{reports.data.items.map((report) => <Card key={report.id} className="surface-hover p-5"><div className="flex items-start gap-3"><span className="grid size-10 place-items-center rounded-xl bg-primary/10 text-primary"><FileBarChart className="size-5" /></span><div className="min-w-0 flex-1"><Link to={`/reports/${report.id}`} className="font-semibold hover:text-primary">{report.title}</Link><p className="mt-1 text-xs text-muted-foreground">{report.report_type.replaceAll("_", " ")} · {report.repository_full_name}</p></div>{report.is_shared && <Badge variant="info"><Share2 className="size-3" />Shared</Badge>}</div><div className="mt-5 flex items-center gap-3 border-t border-border pt-4 text-xs text-muted-foreground"><span>{formatDate(report.created_at)}</span><Button className="ms-auto" size="sm" variant="outline" asChild><Link to={`/reports/${report.id}`}>{t("common.open")}</Link></Button></div></Card>)}</div>}
    </div>
  );
}

export function ReportDetailsPage() {
  const { id = "" } = useParams();
  const { t } = useTranslation();
  const report = useQuery({ queryKey: ["report", id], queryFn: () => api<{ report: Report }>(`/reports/${id}`) });
  const download = async (format: "json" | "csv" | "pdf") => {
    const response = await api<Response>(`/reports/${id}/export?format=${format}`, { raw: true });
    const blob = await response.blob();
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `repopilot-report.${format}`;
    anchor.click();
    URL.revokeObjectURL(url);
  };
  return (
    <div className="space-y-7">
      <PageHeader title={report.data?.report?.title || t("reports.title")} description={report.data?.report?.repository_full_name} actions={<div className="flex gap-2"><Button variant="outline" onClick={() => void download("json")}><FileJson />{t("reports.json")}</Button><Button variant="outline" onClick={() => void download("csv")}><FileText />{t("reports.csv")}</Button><Button onClick={() => void download("pdf")}><Download />{t("reports.pdf")}</Button></div>} />
      {report.isLoading ? <LoadingState /> : report.error ? <ErrorState error={report.error as Error} onRetry={() => void report.refetch()} /> : report.data ? <div className="grid gap-6 xl:grid-cols-[18rem_1fr]"><Card className="surface h-fit p-5"><dl className="space-y-4 text-sm"><div><dt className="text-xs text-muted-foreground">{t("reports.type")}</dt><dd>{report.data.report.report_type}</dd></div><div><dt className="text-xs text-muted-foreground">{t("reports.period")}</dt><dd>{report.data.report.period_start ? `${report.data.report.period_start} — ${report.data.report.period_end || "—"}` : "—"}</dd></div><div><dt className="text-xs text-muted-foreground">{t("reports.generated")}</dt><dd>{formatDate(report.data.report.created_at)}</dd></div><div><dt className="text-xs text-muted-foreground">{t("reports.dataSources")}</dt><dd>GitHub REST API</dd></div></dl><DataFreshness timestamp={report.data.report.created_at} /></Card><Card className="surface overflow-hidden"><pre className="max-h-[680px] overflow-auto p-6 text-xs leading-6 text-muted-foreground">{JSON.stringify(report.data.report.data, null, 2)}</pre></Card></div> : null}
    </div>
  );
}
