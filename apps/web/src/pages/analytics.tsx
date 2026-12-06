import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useQuery } from "@tanstack/react-query";
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Activity, GitCommitHorizontal, GitPullRequest, MessageSquare, Users } from "lucide-react";
import { PageHeader } from "@/components/common/page-header";
import { EmptyState, ErrorState, LoadingState } from "@/components/common/states";
import { RepositoryPicker } from "@/components/common/repository-picker";
import { StatCard } from "@/components/common/stat-card";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { api } from "@/lib/api";
import { formatDate, formatNumber } from "@/lib/utils";
import type { Commit, Contributor, Release } from "@/types";

type AnalyticsData = {
  contributors: Contributor[];
  totals: { contributors: number; pull_requests_sampled: number; issues_sampled: number; events_sampled: number };
  activity: { event_types: Record<string, number>; monthly: Array<{ month: string; count: number }> };
  methodology: string;
};

export function ContributorsPage() {
  const { t, i18n } = useTranslation();
  const [params, setParams] = useSearchParams();
  const [repository, setRepository] = useState(params.get("repo") ?? "");
  const [owner, repo] = repository.split("/");
  const analytics = useQuery({
    queryKey: ["contributors", owner, repo],
    queryFn: () => api<AnalyticsData>(`/repositories/${owner}/${repo}/contributors`),
    enabled: Boolean(owner && repo),
  });
  const changeRepository = (value: string) => { setRepository(value); setParams(value ? { repo: value } : {}); };
  const data = analytics.data;
  const contributionData = data?.contributors.slice(0, 10).map((item) => ({ name: item.login, contributions: item.contributions, pullRequests: item.pull_requests ?? 0, issues: item.issues ?? 0 })) ?? [];
  const eventData = Object.entries(data?.activity.event_types ?? {}).map(([name, value]) => ({ name, value }));
  const colors = ["#256B50", "#397A63", "#73A991", "#A5CDBB", "#4385C7", "#D99632", "#D94B4B", "#7E9187"];

  return (
    <div className="space-y-7">
      <PageHeader title={t("analytics.title")} description={t("analytics.description")} />
      <Card className="surface p-4"><RepositoryPicker value={repository} onChange={changeRepository} /></Card>
      {!repository ? <EmptyState title={t("repositories.title")} /> : analytics.isLoading ? <LoadingState /> : analytics.error ? <ErrorState error={analytics.error as Error} onRetry={() => void analytics.refetch()} /> : data ? (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard label={t("common.contributors")} value={data.totals.contributors} icon={Users} />
            <StatCard label={t("common.pullRequests")} value={data.totals.pull_requests_sampled} icon={GitPullRequest} hint={t("dashboard.sampled")} />
            <StatCard label={t("common.issues")} value={data.totals.issues_sampled} icon={MessageSquare} hint={t("dashboard.sampled")} />
            <StatCard label={t("analytics.trends")} value={data.totals.events_sampled} icon={Activity} hint={t("dashboard.sampled")} />
          </div>
          <div className="grid gap-6 xl:grid-cols-[1.25fr_.75fr]">
            <Card className="surface"><CardHeader><CardTitle>{t("analytics.contributionShare")}</CardTitle></CardHeader><CardContent><div className="h-80"><ResponsiveContainer width="100%" height="100%"><BarChart data={contributionData} layout="vertical" margin={{ left: 15, right: 15 }}><CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#E3EAE5"/><XAxis type="number" allowDecimals={false} tick={{ fontSize: 11 }}/><YAxis type="category" dataKey="name" width={90} tick={{ fontSize: 11 }}/><Tooltip contentStyle={{ borderRadius: 12, border: "1px solid #E3EAE5" }}/><Bar dataKey="contributions" fill="#256B50" radius={[0, 5, 5, 0]} /></BarChart></ResponsiveContainer></div></CardContent></Card>
            <Card className="surface"><CardHeader><CardTitle>{t("analytics.reviewActivity")}</CardTitle></CardHeader><CardContent><div className="h-80"><ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={eventData} dataKey="value" nameKey="name" innerRadius={55} outerRadius={95} paddingAngle={3}>{eventData.map((_, index) => <Cell key={index} fill={colors[index % colors.length]} />)}</Pie><Tooltip contentStyle={{ borderRadius: 12, border: "1px solid #E3EAE5" }}/></PieChart></ResponsiveContainer></div><p className="text-center text-xs text-muted-foreground">GitHub event types visible to the current token</p></CardContent></Card>
          </div>
          <Card className="surface overflow-hidden"><CardHeader><CardTitle>{t("analytics.trends")}</CardTitle></CardHeader><CardContent><div className="h-64"><ResponsiveContainer width="100%" height="100%"><AreaChart data={data.activity.monthly}><defs><linearGradient id="monthly" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#397A63" stopOpacity={.25}/><stop offset="95%" stopColor="#397A63" stopOpacity={0}/></linearGradient></defs><CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E3EAE5"/><XAxis dataKey="month" tick={{ fontSize: 11 }}/><YAxis allowDecimals={false} tick={{ fontSize: 11 }}/><Tooltip contentStyle={{ borderRadius: 12, border: "1px solid #E3EAE5" }}/><Area type="monotone" dataKey="count" stroke="#397A63" fill="url(#monthly)" /></AreaChart></ResponsiveContainer></div></CardContent></Card>
          <Card className="surface overflow-hidden"><CardHeader><CardTitle>{t("common.contributors")}</CardTitle></CardHeader><div className="divide-y divide-border">{data.contributors.map((contributor) => <div key={contributor.login} className="flex items-center gap-4 p-4"><span className="grid size-10 place-items-center rounded-full bg-primary/10 text-xs font-bold text-primary">{contributor.login.slice(0, 2).toUpperCase()}</span><div className="min-w-0 flex-1"><p className="font-medium">{contributor.login}</p><p className="text-xs text-muted-foreground">{contributor.type ?? "User"}</p></div><div className="text-end text-xs text-muted-foreground"><p>{formatNumber(contributor.contributions, i18n.language)} commits</p><p>{contributor.pull_requests ?? 0} PRs · {contributor.issues ?? 0} issues</p></div></div>)}</div></Card>
          <p className="text-xs leading-5 text-muted-foreground">{data.methodology}</p>
        </>
      ) : null}
    </div>
  );
}

export function CommitsPage() {
  const { t, i18n } = useTranslation();
  const [params, setParams] = useSearchParams();
  const [repository, setRepository] = useState(params.get("repo") ?? "");
  const [owner, repo] = repository.split("/");
  const commits = useQuery({ queryKey: ["commits", owner, repo], queryFn: () => api<{ items: Commit[] }>(`/repositories/${owner}/${repo}/commits?per_page=50`), enabled: Boolean(owner && repo) });
  const changeRepository = (value: string) => { setRepository(value); setParams(value ? { repo: value } : {}); };
  return <div className="space-y-7"><PageHeader title={t("commits.title")} description={t("commits.description")} /><Card className="surface p-4"><RepositoryPicker value={repository} onChange={changeRepository} /></Card>{!repository ? <EmptyState title={t("repositories.title")} /> : commits.isLoading ? <LoadingState /> : commits.error ? <ErrorState error={commits.error as Error} onRetry={() => void commits.refetch()} /> : <Card className="surface overflow-hidden">{commits.data?.items.map((commit) => <div key={commit.sha} className="flex items-start gap-4 border-b border-border p-5 last:border-0"><GitCommitHorizontal className="mt-1 size-4 shrink-0 text-primary" /><div className="min-w-0 flex-1"><p className="text-sm font-medium">{commit.commit?.message}</p><p className="mt-1 text-xs text-muted-foreground">{commit.sha.slice(0, 8)} · {commit.commit?.author?.name} · {commit.commit?.author?.date && new Date(commit.commit.author.date).toLocaleString(i18n.language)}</p></div></div>)}</Card>}</div>;
}

export function ReleasesPage() {
  const { t, i18n } = useTranslation();
  const [params, setParams] = useSearchParams();
  const [repository, setRepository] = useState(params.get("repo") ?? "");
  const [owner, repo] = repository.split("/");
  const releases = useQuery({ queryKey: ["releases", owner, repo], queryFn: () => api<{ items: Release[] }>(`/repositories/${owner}/${repo}/releases?per_page=50`), enabled: Boolean(owner && repo) });
  const changeRepository = (value: string) => { setRepository(value); setParams(value ? { repo: value } : {}); };
  const checklist = ["Version selected", "Release notes written", "Changelog updated", "Tests passed", "Tag and publish approved"];
  const [checked, setChecked] = useState<number[]>([]);
  return (
    <div className="space-y-7">
      <PageHeader title={t("releases.title")} description={t("releases.description")} />
      <Card className="surface p-4"><RepositoryPicker value={repository} onChange={changeRepository} /></Card>
      <div className="grid gap-6 xl:grid-cols-[1fr_20rem]">
        {!repository ? <EmptyState title={t("repositories.title")} /> : releases.isLoading ? <LoadingState /> : releases.error ? <ErrorState error={releases.error as Error} onRetry={() => void releases.refetch()} /> : !releases.data?.items.length ? <EmptyState title={t("common.empty")} /> : <div className="space-y-3">{releases.data.items.map((release) => <Card key={release.id} className="surface p-5"><div className="flex flex-wrap items-start gap-3"><div className="min-w-0 flex-1"><div className="flex items-center gap-2"><h2 className="font-semibold">{release.name || release.tag_name}</h2><Badge variant="outline">{release.tag_name}</Badge>{release.draft && <Badge variant="warning">{t("releases.draft")}</Badge>}{release.prerelease && <Badge variant="info">{t("releases.prerelease")}</Badge>}</div><p className="mt-1 text-xs text-muted-foreground">{t("releases.published")}: {formatDate(release.published_at, i18n.language)}</p><p className="mt-4 whitespace-pre-wrap text-sm leading-6 text-muted-foreground">{release.body || "No release notes provided."}</p></div><a href={release.html_url} target="_blank" rel="noreferrer" className="text-primary"><GitCommitHorizontal className="size-4" /></a></div></Card>)}</div>}
        <Card className="surface h-fit p-5"><h2 className="font-semibold">{t("releases.checklist")}</h2><p className="mt-2 text-xs leading-5 text-muted-foreground">{t("releases.checklistDescription")}</p><div className="mt-4 space-y-3">{checklist.map((item, index) => <label key={item} className="flex items-start gap-3 text-sm"><input type="checkbox" checked={checked.includes(index)} onChange={() => setChecked((current) => current.includes(index) ? current.filter((value) => value !== index) : [...current, index])} className="mt-0.5 size-4 rounded border-border accent-[#256B50]" /><span className={checked.includes(index) ? "text-muted-foreground line-through" : ""}>{item}</span></label>)}</div></Card>
      </div>
    </div>
  );
}
