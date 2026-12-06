import { Link, useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowUpRight,
  CalendarDays,
  CircleDot,
  GitBranch,
  GitCommitHorizontal,
  GitPullRequest,
  Github,
  Globe2,
  Scale,
  Tag,
} from "lucide-react";
import { PageHeader } from "@/components/common/page-header";
import { EmptyState, ErrorState, LoadingState } from "@/components/common/states";
import { DataFreshness } from "@/components/common/freshness";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Progress } from "@/components/ui/progress";
import { api } from "@/lib/api";
import { formatDate, formatNumber } from "@/lib/utils";
import type { HealthReport, Repository } from "@/types";

type RepositoryResponse = { repository: Repository; full_name: string; tracked: boolean; favorite: boolean };

function MetadataItem({ icon: Icon, label, value }: { icon: typeof Globe2; label: string; value: React.ReactNode }) {
  return <div className="flex gap-3"><span className="grid size-9 shrink-0 place-items-center rounded-lg bg-muted text-muted-foreground"><Icon className="size-4" /></span><div className="min-w-0"><p className="text-xs text-muted-foreground">{label}</p><p className="mt-0.5 truncate text-sm font-medium">{value || "—"}</p></div></div>;
}

export function RepositoryDetailsPage() {
  const { owner = "", repo = "" } = useParams();
  const { t, i18n } = useTranslation();
  const fullName = `${owner}/${repo}`;
  const details = useQuery({
    queryKey: ["repository", fullName],
    queryFn: () => api<RepositoryResponse>(`/repositories/${owner}/${repo}`),
    retry: false,
  });
  const health = useQuery({
    queryKey: ["repository-health", fullName],
    queryFn: () => api<HealthReport>(`/repositories/${owner}/${repo}/health`),
    retry: false,
  });
  const metadata = details.data?.repository;

  if (details.isLoading) return <LoadingState cards={2} />;
  if (details.error) return <ErrorState error={details.error as Error} onRetry={() => void details.refetch()} />;
  if (!metadata) return <EmptyState title={t("common.empty")} />;

  return (
    <div className="space-y-7">
      <PageHeader
        eyebrow={(typeof metadata.owner === "object" ? metadata.owner?.login : metadata.owner) || owner}
        title={metadata.name || repo}
        description={metadata.description || "No repository description provided."}
        actions={<Button asChild><a href={metadata.html_url} target="_blank" rel="noreferrer">{t("repository.openGithub")}<ArrowUpRight /></a></Button>}
      />
      <div className="flex flex-wrap gap-2">
        <Badge variant={metadata.private ? "warning" : "success"}>{metadata.private ? t("common.private") : t("common.public")}</Badge>
        {metadata.language && <Badge variant="secondary">{metadata.language}</Badge>}
        {details.data?.tracked && <Badge>{t("repositories.tracked")}</Badge>}
        {details.data?.favorite && <Badge variant="info">Favorite</Badge>}
      </div>

      <Tabs defaultValue="overview">
        <TabsList className="flex-wrap">
          <TabsTrigger value="overview">{t("repository.overview")}</TabsTrigger>
          <TabsTrigger value="health">{t("repository.health")}</TabsTrigger>
          <TabsTrigger value="issues">{t("repository.issues")}</TabsTrigger>
          <TabsTrigger value="pulls">{t("repository.pulls")}</TabsTrigger>
          <TabsTrigger value="commits">{t("repository.commits")}</TabsTrigger>
          <TabsTrigger value="contributors">{t("repository.contributors")}</TabsTrigger>
          <TabsTrigger value="releases">{t("repository.releases")}</TabsTrigger>
        </TabsList>
        <TabsContent value="overview">
          <div className="grid gap-6 xl:grid-cols-[1.25fr_.75fr]">
            <Card className="surface">
              <CardHeader><CardTitle>{t("common.details")}</CardTitle></CardHeader>
              <CardContent className="grid gap-6 sm:grid-cols-2">
                <MetadataItem icon={GitBranch} label={t("repository.defaultBranch")} value={metadata.default_branch} />
                <MetadataItem icon={Globe2} label={t("repository.visibility")} value={metadata.visibility || (metadata.private ? t("common.private") : t("common.public"))} />
                <MetadataItem icon={Scale} label={t("repository.license")} value={metadata.license?.spdx_id || metadata.license?.name} />
                <MetadataItem icon={CalendarDays} label={t("repository.updatedAt")} value={formatDate(metadata.updated_at, i18n.language)} />
                <MetadataItem icon={CircleDot} label={t("common.stars")} value={formatNumber(metadata.stargazers_count ?? metadata.stars ?? 0, i18n.language)} />
                <MetadataItem icon={GitCommitHorizontal} label={t("common.forks")} value={formatNumber(metadata.forks ?? 0, i18n.language)} />
              </CardContent>
            </Card>
            <Card className="surface">
              <CardHeader><CardTitle>{t("repository.topics")}</CardTitle></CardHeader>
              <CardContent><div className="flex flex-wrap gap-2">{metadata.topics?.length ? metadata.topics.map((topic) => <Badge key={topic} variant="secondary"><Tag className="size-3" />{topic}</Badge>) : <p className="text-sm text-muted-foreground">{t("common.none")}</p>}</div></CardContent>
            </Card>
          </div>
          <Card className="surface mt-6 p-5">
            <div className="flex items-center gap-3"><Github className="size-5 text-primary" /><div><p className="text-sm font-semibold">{fullName}</p><p className="text-xs text-muted-foreground">{t("common.source")}: GitHub REST API</p></div></div>
          </Card>
        </TabsContent>
        <TabsContent value="health">
          {health.isLoading ? <LoadingState /> : health.error ? <ErrorState error={health.error as Error} onRetry={() => void health.refetch()} /> : health.data ? <HealthReportView report={health.data} /> : null}
        </TabsContent>
        {[
          ["issues", "/issues", t("repository.issues")],
          ["pulls", "/pull-requests", t("repository.pulls")],
          ["commits", "/commits", t("repository.commits")],
          ["contributors", "/contributors", t("repository.contributors")],
          ["releases", "/releases", t("repository.releases")],
        ].map(([key, path, label]) => (
          <TabsContent value={key} key={key}>
            <Card className="surface p-8 text-center"><p className="text-sm text-muted-foreground">Open the dedicated {label.toLowerCase()} view for live GitHub records.</p><Button className="mt-5" asChild><Link to={`${path}?repo=${encodeURIComponent(fullName)}`}>{label}</Link></Button></Card>
          </TabsContent>
        ))}
      </Tabs>
    </div>
  );
}

export function HealthReportView({ report }: { report: HealthReport }) {
  const { t } = useTranslation();
  return (
    <div className="grid gap-6 xl:grid-cols-[.75fr_1.25fr]">
      <Card className="surface p-6">
        <div className="flex items-end gap-3"><span className="text-5xl font-bold tracking-[-0.05em] text-primary">{report.score}</span><span className="pb-1 text-sm text-muted-foreground">/ {report.maximum_score}</span></div>
        <h2 className="mt-4 text-lg font-semibold">{t("health.score")}</h2>
        <Progress value={report.score} className="mt-4" />
        <div className="mt-6 space-y-3 border-t border-border pt-5 text-sm">
          <p><span className="text-muted-foreground">{t("repository.defaultBranch")}: </span>{report.default_branch}</p>
          <DataFreshness timestamp={report.generated_at} />
        </div>
        <details className="mt-5 rounded-xl bg-muted p-4 text-sm"><summary className="cursor-pointer font-semibold">{t("health.methodology")}</summary><p className="mt-3 leading-6 text-muted-foreground">{report.methodology.description}</p><ul className="mt-3 space-y-1 text-xs text-muted-foreground">{report.methodology.rules.map((rule) => <li key={rule.key}>{rule.title}: {rule.weight} points</li>)}</ul></details>
        <p className="mt-4 text-xs leading-5 text-muted-foreground">{report.methodology.limitations}</p>
      </Card>
      <Card className="surface overflow-hidden">
        <CardHeader><CardTitle>{t("health.methodology")}</CardTitle></CardHeader>
        <CardContent className="divide-y divide-border">
          {report.checks.map((check) => (
            <details key={check.key} className="group py-4 first:pt-0 last:pb-0">
              <summary className="flex cursor-pointer list-none items-center gap-3">
                <span className={`size-2.5 rounded-full ${check.passed ? "bg-success" : "bg-warning"}`} />
                <span className="flex-1 text-sm font-medium">{check.title}</span>
                <Badge variant={check.passed ? "success" : "warning"}>{check.passed ? t("health.passed") : t("health.finding")}</Badge>
                <span className="text-xs text-muted-foreground">{check.weight} pts</span>
              </summary>
              <div className="ms-5 mt-3 rounded-lg bg-muted p-3 text-xs leading-5 text-muted-foreground"><p><strong>{t("health.recommendation")}:</strong> {check.recommendation}</p><a href={check.evidence} target="_blank" rel="noreferrer" className="mt-2 inline-flex items-center gap-1 font-medium text-primary">{t("health.evidence")}<ArrowUpRight className="size-3" /></a></div>
            </details>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}

export function RepositoryHealthPage() {
  const { owner = "", repo = "" } = useParams();
  const { t } = useTranslation();
  const health = useQuery({ queryKey: ["repository-health", owner, repo], queryFn: () => api<HealthReport>(`/repositories/${owner}/${repo}/health`) });
  return (
    <div className="space-y-7">
      <PageHeader title={t("health.title")} description={t("health.description")} actions={<Button variant="outline" asChild><Link to={`/repositories/${owner}/${repo}`}><GitPullRequest />{t("repository.overview")}</Link></Button>} />
      {health.isLoading ? <LoadingState /> : health.error ? <ErrorState error={health.error as Error} onRetry={() => void health.refetch()} /> : health.data ? <HealthReportView report={health.data} /> : null}
    </div>
  );
}
