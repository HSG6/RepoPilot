import { useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useQuery } from "@tanstack/react-query";
import {
  Activity,
  ArrowUpRight,
  Boxes,
  GitCommitHorizontal,
  GitPullRequest,
  RefreshCw,
  Star,
  TriangleAlert,
} from "lucide-react";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { PageHeader } from "@/components/common/page-header";
import { StatCard } from "@/components/common/stat-card";
import { EmptyState, ErrorState, LoadingState } from "@/components/common/states";
import { DataFreshness } from "@/components/common/freshness";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { api, queryString } from "@/lib/api";
import { formatDate, formatNumber } from "@/lib/utils";
import { useAuthStore } from "@/stores/auth";

type DashboardData = {
  generated_at: string;
  period_days: number;
  totals: {
    repositories: number;
    stars: number;
    forks: number;
    open_issues_sampled: number;
    open_pull_requests_sampled: number;
  };
  repositories: Array<{
    id: string;
    full_name: string;
    html_url: string;
    stars: number;
    forks: number;
    open_issues_reported_by_github: number;
    open_issues_sampled: number;
    open_pull_requests_sampled: number;
    recent_commits: Array<{ sha: string; message: string; author?: { name?: string; date?: string }; html_url?: string }>;
    recent_releases: Array<{ id: number; tag_name: string; name?: string; published_at?: string; html_url: string }>;
    updated_at?: string;
  }>;
  favorites: Array<{ id: string; full_name: string; html_url: string }>;
  contributors: Array<{ login: string; avatar_url?: string; contributions: number }>;
  health: Array<{ repository: string; score: number; level: string; findings: number }>;
  recent_activity: Array<{ type: string; repository: string; sha?: string; message?: string; tag?: string; name?: string; published_at?: string; html_url?: string; author?: { name?: string; date?: string } }>;
  errors: Array<{ repository: string; message: string }>;
};

export function DashboardPage() {
  const { t, i18n } = useTranslation();
  const [days, setDays] = useState(30);
  const user = useAuthStore((state) => state.user);
  const { data, isLoading, error, refetch, isFetching } = useQuery({
    queryKey: ["dashboard", days],
    queryFn: () => api<DashboardData>(`/dashboard${queryString({ days })}`),
    refetchInterval: 120_000,
  });

  const chartData = (data?.repositories ?? []).flatMap((repo) =>
    (repo.recent_commits ?? []).map((commit) => ({
      date: commit.author?.date?.slice(0, 10),
      commits: 1,
      repository: repo.full_name,
    })),
  );

  return (
    <div className="space-y-7">
      <PageHeader
        eyebrow={user?.name}
        title={t("dashboard.title")}
        description={t("dashboard.description")}
        actions={
          <>
            <Select value={days} onChange={(event) => setDays(Number(event.target.value))} className="w-36" aria-label="Date range">
              <option value={7}>7 days</option><option value={30}>30 days</option><option value={90}>90 days</option><option value={365}>365 days</option>
            </Select>
            <Button variant="outline" onClick={() => void refetch()} disabled={isFetching}><RefreshCw className={isFetching ? "animate-spin" : ""} />{t("common.refresh")}</Button>
          </>
        }
      />

      {isLoading ? <LoadingState cards={2} /> : error ? <ErrorState error={error as Error} onRetry={() => void refetch()} /> : !data ? null : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
            <StatCard label={t("dashboard.totalRepositories")} value={data.totals.repositories} icon={Boxes} delay={0} />
            <StatCard label={t("dashboard.stars")} value={data.totals.stars} icon={Star} delay={.04} />
            <StatCard label={t("dashboard.forks")} value={data.totals.forks} icon={GitCommitHorizontal} delay={.08} />
            <StatCard label={t("dashboard.openIssues")} value={data.totals.open_issues_sampled} icon={TriangleAlert} hint={t("dashboard.sampled")} delay={.12} />
            <StatCard label={t("dashboard.openPulls")} value={data.totals.open_pull_requests_sampled} icon={GitPullRequest} hint={t("dashboard.sampled")} delay={.16} />
          </div>

          {data.errors.length > 0 && (
            <Card className="border-warning/30 bg-warning/5 p-4 text-sm">
              <p className="font-semibold text-warning">{t("common.error")}</p>
              {data.errors.map((item) => <p key={item.repository} className="mt-1 text-muted-foreground">{item.repository}: {item.message}</p>)}
            </Card>
          )}

          <div className="grid gap-6 xl:grid-cols-[1.45fr_.85fr]">
            <Card className="surface overflow-hidden">
              <CardHeader className="flex-row items-center justify-between space-y-0">
                <div><CardTitle>{t("dashboard.activity")}</CardTitle><p className="mt-1 text-xs text-muted-foreground">{t("dashboard.sampled")}</p></div>
                <DataFreshness timestamp={data.generated_at} />
              </CardHeader>
              <CardContent>
                {chartData.length > 0 ? (
                  <div className="h-72 w-full" aria-label={t("dashboard.activity")}>
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={chartData} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
                        <defs><linearGradient id="activityFill" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#256B50" stopOpacity={0.24}/><stop offset="95%" stopColor="#256B50" stopOpacity={0}/></linearGradient></defs>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E3EAE5" />
                        <XAxis dataKey="date" tick={{ fontSize: 11, fill: "#68776E" }} tickLine={false} axisLine={false} />
                        <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "#68776E" }} tickLine={false} axisLine={false} />
                        <Tooltip contentStyle={{ borderRadius: 12, border: "1px solid #E3EAE5", boxShadow: "0 8px 24px rgba(23,35,29,.08)" }} />
                        <Area type="monotone" dataKey="commits" stroke="#256B50" fill="url(#activityFill)" strokeWidth={2.2} />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                ) : <EmptyState title={t("common.empty")} description={t("dashboard.noRepositories")} action={<Button asChild><Link to="/repositories">{t("common.add")}</Link></Button>} />}
              </CardContent>
            </Card>

            <Card className="surface">
              <CardHeader><CardTitle>{t("dashboard.contributors")}</CardTitle></CardHeader>
              <CardContent>
                {data.contributors.length ? (
                  <div className="space-y-4">
                    {data.contributors.map((contributor) => (
                      <div key={contributor.login} className="flex items-center gap-3">
                        {contributor.avatar_url ? <img src={contributor.avatar_url} alt="" className="size-9 rounded-full" /> : <span className="grid size-9 place-items-center rounded-full bg-primary/10 text-xs font-bold text-primary">{contributor.login.slice(0, 2).toUpperCase()}</span>}
                        <div className="min-w-0 flex-1"><p className="truncate text-sm font-medium">{contributor.login}</p><p className="text-xs text-muted-foreground">{formatNumber(contributor.contributions, i18n.language)} {t("common.commits").toLowerCase()}</p></div>
                        <div className="w-20"><Progress value={data.contributors[0]?.contributions ? (contributor.contributions / data.contributors[0].contributions) * 100 : 0} /></div>
                      </div>
                    ))}
                  </div>
                ) : <p className="py-8 text-center text-sm text-muted-foreground">{t("common.empty")}</p>}
              </CardContent>
            </Card>
          </div>

          <div className="grid gap-6 xl:grid-cols-3">
            <Card className="surface xl:col-span-2">
              <CardHeader className="flex-row items-center justify-between space-y-0"><CardTitle>{t("dashboard.recentReleases")}</CardTitle><Button variant="ghost" size="sm" asChild><Link to="/releases">{t("common.viewAll")}</Link></Button></CardHeader>
              <CardContent>
                {data.repositories.some((repo) => repo.recent_releases.length) ? (
                  <div className="divide-y divide-border">
                    {data.repositories.flatMap((repo) => repo.recent_releases.map((release) => (
                      <a key={release.id} href={release.html_url} target="_blank" rel="noreferrer" className="flex items-center gap-4 py-3 first:pt-0 last:pb-0">
                        <span className="grid size-9 place-items-center rounded-lg bg-primary/10 text-primary"><GitCommitHorizontal className="size-4" /></span>
                        <span className="min-w-0 flex-1"><span className="block truncate text-sm font-medium">{release.name || release.tag_name}</span><span className="block text-xs text-muted-foreground">{repo.full_name} · {formatDate(release.published_at, i18n.language)}</span></span>
                        <ArrowUpRight className="size-4 text-muted-foreground" />
                      </a>
                    )))}
                  </div>
                ) : <p className="py-8 text-center text-sm text-muted-foreground">{t("common.empty")}</p>}
              </CardContent>
            </Card>
            <Card className="surface">
              <CardHeader><CardTitle>{t("dashboard.health")}</CardTitle></CardHeader>
              <CardContent className="space-y-4">
                {data.health.length ? data.health.map((health) => (
                  <div key={health.repository}><div className="flex items-center justify-between"><span className="text-sm font-medium">{health.repository}</span><Badge variant={health.score >= 70 ? "success" : "warning"}>{health.score}/100</Badge></div><Progress value={health.score} className="mt-3" /><p className="mt-2 text-xs text-muted-foreground">{health.findings} findings</p></div>
                )) : <p className="py-8 text-center text-sm text-muted-foreground">{t("common.empty")}</p>}
              </CardContent>
            </Card>
          </div>

          <Card className="surface">
            <CardHeader className="flex-row items-center justify-between space-y-0"><div><CardTitle>{t("dashboard.activity")}</CardTitle><p className="mt-1 text-xs text-muted-foreground">{t("common.source")}: {t("common.source")}</p></div><Activity className="size-5 text-primary" /></CardHeader>
            <CardContent>
              {data.recent_activity.length ? <div className="divide-y divide-border">{data.recent_activity.slice(0, 12).map((item, index) => (
                <div key={`${item.type}-${item.sha || item.tag || index}`} className="flex items-start gap-3 py-3 first:pt-0 last:pb-0">
                  <span className="mt-1 size-2 rounded-full bg-primary" /><div className="min-w-0 flex-1"><p className="truncate text-sm">{item.message || item.name || item.tag}</p><p className="mt-0.5 text-xs text-muted-foreground">{item.repository} · {formatDate(item.published_at || item.author?.date, i18n.language)}</p></div><Badge variant="outline">{item.type}</Badge>
                </div>
              ))}</div> : <EmptyState title={t("common.empty")} />}
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
