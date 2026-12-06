import { useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Bookmark, ExternalLink, Search, Sparkles } from "lucide-react";
import { PageHeader } from "@/components/common/page-header";
import { EmptyState, ErrorState, LoadingState } from "@/components/common/states";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { api, queryString } from "@/lib/api";
import { formatNumber } from "@/lib/utils";
import type { Repository } from "@/types";

type DiscoveryRepository = Repository & { stargazers_count?: number; forks_count?: number; open_issues_count?: number; owner?: { login: string } };
type DiscoveryIssue = { id: number; number: number; title: string; html_url: string; repository_url: string; comments: number; created_at: string; user?: { login: string }; labels?: Array<{ name: string }> };

export function DiscoveryPage() {
  const { t, i18n } = useTranslation();
  const [query, setQuery] = useState("");
  const [topic, setTopic] = useState("");
  const [language, setLanguage] = useState("");
  const [sort, setSort] = useState("updated");
  const [label, setLabel] = useState("good first issue");
  const repositories = useQuery({
    queryKey: ["discovery", query, topic, language, sort],
    queryFn: () => api<{ items: DiscoveryRepository[]; total_count: number; incomplete_results: boolean; limit_disclosure: string }>(`/discovery/repositories${queryString({ q: query, topic, language, sort, per_page: 30 })}`),
  });
  const issues = useQuery({
    queryKey: ["discovery-issues", label, language],
    queryFn: () => api<{ items: DiscoveryIssue[]; total_count: number; limit_disclosure: string }>(`/discovery/issues${queryString({ label, language, per_page: 30 })}`),
  });
  const saveRepository = useMutation({
    mutationFn: (repository: DiscoveryRepository) => api("/repositories", { method: "POST", body: { url: repository.html_url } }),
  });

  return (
    <div className="space-y-7">
      <PageHeader title={t("discovery.title")} description={t("discovery.description")} />
      <Tabs defaultValue="repositories">
        <TabsList><TabsTrigger value="repositories">{t("common.search")}</TabsTrigger><TabsTrigger value="issues">{t("discovery.goodFirst")}</TabsTrigger></TabsList>
        <TabsContent value="repositories">
          <Card className="surface p-4">
            <div className="grid gap-3 lg:grid-cols-[1.2fr_.8fr_.8fr_.8fr]">
              <div className="relative"><Search className="absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" /><Input value={query} onChange={(event) => setQuery(event.target.value)} placeholder={t("repositories.searchPlaceholder")} className="ps-9" /></div>
              <Input value={topic} onChange={(event) => setTopic(event.target.value)} placeholder={t("discovery.topic")} />
              <Input value={language} onChange={(event) => setLanguage(event.target.value)} placeholder={t("discovery.language")} />
              <Select value={sort} onChange={(event) => setSort(event.target.value)}><option value="updated">{t("discovery.recentlyUpdated")}</option><option value="stars">{t("discovery.popular")}</option><option value="forks">{t("discovery.emerging")}</option></Select>
            </div>
          </Card>
          <p className="mt-4 text-xs text-muted-foreground">{t("discovery.freshness")}</p>
          {repositories.isLoading ? <div className="mt-5"><LoadingState /></div> : repositories.error ? <div className="mt-5"><ErrorState error={repositories.error as Error} onRetry={() => void repositories.refetch()} /></div> : !repositories.data?.items.length ? <div className="mt-5"><EmptyState title={t("common.noResults")} /></div> : (
            <div className="mt-5 grid gap-4 md:grid-cols-2 xl:grid-cols-3">{repositories.data.items.map((repository) => (
              <Card key={repository.full_name} className="surface-hover flex h-full flex-col p-5">
                <div className="flex items-start gap-3"><span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary"><Sparkles className="size-5" /></span><div className="min-w-0 flex-1"><Link to={`/repositories/${repository.full_name}`} className="block truncate font-semibold hover:text-primary">{repository.full_name}</Link><p className="mt-1 line-clamp-2 min-h-10 text-sm leading-5 text-muted-foreground">{repository.description || "No description provided."}</p></div></div>
                <div className="mt-4 flex flex-wrap gap-1.5">{repository.topics?.slice(0, 4).map((item) => <Badge key={item} variant="secondary">{item}</Badge>)}</div>
                <div className="mt-auto flex items-center gap-3 pt-5 text-xs text-muted-foreground"><span>★ {formatNumber(repository.stargazers_count ?? repository.stars ?? 0, i18n.language)}</span><span>⑂ {formatNumber(repository.forks_count ?? repository.forks ?? 0, i18n.language)}</span><Button className="ms-auto" size="sm" variant="outline" onClick={() => saveRepository.mutate(repository)} disabled={saveRepository.isPending}><Bookmark />{t("discovery.save")}</Button></div>
              </Card>
            ))}</div>
          )}
        </TabsContent>
        <TabsContent value="issues">
          <Card className="surface p-4"><div className="grid gap-3 sm:grid-cols-[1fr_1fr]"><Select value={label} onChange={(event) => setLabel(event.target.value)}><option value="good first issue">{t("discovery.goodFirst")}</option><option value="help wanted">{t("discovery.helpWanted")}</option><option value="documentation">{t("discovery.beginner")}</option></Select><Input value={language} onChange={(event) => setLanguage(event.target.value)} placeholder={t("discovery.language")} /></div></Card>
          {issues.isLoading ? <div className="mt-5"><LoadingState /></div> : issues.error ? <div className="mt-5"><ErrorState error={issues.error as Error} onRetry={() => void issues.refetch()} /></div> : <div className="mt-5 space-y-3">{issues.data?.items.map((issue) => <Card key={issue.id} className="surface p-5"><div className="flex items-start gap-3"><div className="min-w-0 flex-1"><p className="font-semibold">{issue.title}</p><div className="mt-2 flex flex-wrap gap-2">{issue.labels?.map((item) => <Badge key={item.name} variant="secondary">{item.name}</Badge>)}</div><p className="mt-2 text-xs text-muted-foreground">#{issue.number} · {issue.user?.login} · {issue.comments} comments</p></div><a href={issue.html_url} target="_blank" rel="noreferrer" className="text-primary"><ExternalLink className="size-4" /></a></div></Card>)}</div>}
        </TabsContent>
      </Tabs>
    </div>
  );
}
