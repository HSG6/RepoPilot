import { useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { ArrowUpRight, GitFork, Github, Plus, Search, Star } from "lucide-react";
import { PageHeader } from "@/components/common/page-header";
import { EmptyState, ErrorState, LoadingState } from "@/components/common/states";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select } from "@/components/ui/select";
import { api, queryString } from "@/lib/api";
import { formatNumber } from "@/lib/utils";
import type { Repository } from "@/types";

const repositorySchema = z.object({
  url: z.string().min(1, "Required").refine((value) => /^https:\/\/github\.com\/[^/]+\/[^/]+/.test(value), "Invalid URL"),
});

type RepositoryForm = z.infer<typeof repositorySchema>;

function RepositoryCard({ repository }: { repository: Repository }) {
  const { t } = useTranslation();
  const fullName = repository.full_name;
  return (
    <Card className="surface-hover group flex h-full flex-col p-5">
      <div className="flex items-start gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary"><Github className="size-5" /></span>
        <div className="min-w-0 flex-1">
          <Link to={`/repositories/${fullName}`} className="block truncate font-semibold hover:text-primary">{fullName}</Link>
          <p className="mt-1 line-clamp-2 min-h-10 text-sm leading-5 text-muted-foreground">{repository.description || "No repository description provided."}</p>
        </div>
        <a href={repository.html_url} target="_blank" rel="noreferrer" className="text-muted-foreground transition hover:text-primary" aria-label={t("common.openGithub")}><ArrowUpRight className="size-4" /></a>
      </div>
      <div className="mt-5 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
        {repository.language && <Badge variant="secondary">{repository.language}</Badge>}
        {repository.private && <Badge variant="warning">{t("common.private")}</Badge>}
        <span className="ms-auto inline-flex items-center gap-1"><Star className="size-3.5" />{formatNumber(repository.stars ?? 0)}</span>
        <span className="inline-flex items-center gap-1"><GitFork className="size-3.5" />{formatNumber(repository.forks ?? 0)}</span>
      </div>
    </Card>
  );
}

export function RepositoriesPage() {
  const { t, i18n } = useTranslation();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState("updated");
  const [addError, setAddError] = useState<string | null>(null);
  const { register, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm<RepositoryForm>({
    resolver: zodResolver(repositorySchema),
    defaultValues: { url: "" },
  });

  const accessible = useQuery({
    queryKey: ["repositories"],
    queryFn: () => api<{ items: Repository[]; total_accessible: number }>("/repositories"),
    retry: false,
  });
  const discovery = useQuery({
    queryKey: ["repository-search", search, sort],
    queryFn: () => api<{ items: Repository[]; total_count: number }>(`/discovery/repositories${queryString({ q: search, sort, per_page: 30 })}`),
    enabled: search.trim().length >= 2,
  });
  const addRepository = useMutation({
    mutationFn: (payload: RepositoryForm) => api("/repositories", { method: "POST", body: { url: payload.url } }),
    onSuccess: async () => {
      setAddError(null);
      reset();
      await queryClient.invalidateQueries({ queryKey: ["repositories"] });
    },
    onError: (error: Error) => setAddError(error.message),
  });

  const visible = (accessible.data?.items ?? []).filter((repo) => repo.tracked);
  const searchResults = (discovery.data?.items ?? []).slice().sort((a, b) => {
    if (sort === "stars") return (b.stargazers_count ?? b.stars ?? 0) - (a.stargazers_count ?? a.stars ?? 0);
    if (sort === "name") return a.full_name.localeCompare(b.full_name);
    return new Date(b.updated_at ?? 0).getTime() - new Date(a.updated_at ?? 0).getTime();
  });

  return (
    <div className="space-y-7">
      <PageHeader title={t("repositories.title")} description={t("repositories.description")} actions={<Button onClick={() => document.getElementById("add-repo")?.focus()}><Plus />{t("repositories.addByUrl")}</Button>} />
      <Tabs defaultValue="tracked">
        <TabsList><TabsTrigger value="tracked">{t("repositories.tracked")}</TabsTrigger><TabsTrigger value="search">{t("common.search")}</TabsTrigger></TabsList>
        <TabsContent value="tracked">
          {accessible.isLoading ? <LoadingState /> : accessible.error ? <ErrorState error={accessible.error as Error} onRetry={() => void accessible.refetch()} /> : visible.length === 0 ? (
            <EmptyState title={t("dashboard.noRepositories")} description={t("repositories.description")} action={<Button asChild><Link to="/discovery">{t("common.search")}</Link></Button>} />
          ) : <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{visible.map((repository) => <RepositoryCard key={repository.full_name} repository={repository} />)}</div>}
        </TabsContent>
        <TabsContent value="search">
          <div className="surface mb-5 flex flex-col gap-3 p-4 sm:flex-row">
            <div className="relative flex-1"><Search className="absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" /><Input value={search} onChange={(event) => setSearch(event.target.value)} placeholder={t("repositories.searchPlaceholder")} className="ps-9" /></div>
            <Select value={sort} onChange={(event) => setSort(event.target.value)} className="sm:w-48"><option value="updated">{t("repositories.sortUpdated")}</option><option value="stars">{t("repositories.sortStars")}</option><option value="name">{t("repositories.sortName")}</option></Select>
          </div>
          {search.trim().length < 2 ? <EmptyState title={t("common.searchRepositories")} description={t("discovery.freshness")} /> : discovery.isLoading ? <LoadingState /> : discovery.error ? <ErrorState error={discovery.error as Error} onRetry={() => void discovery.refetch()} /> : searchResults.length === 0 ? <EmptyState title={t("common.noResults")} /> : (
            <>
              <div className="mb-4 flex items-center justify-between"><p className="text-sm text-muted-foreground">{formatNumber(discovery.data?.total_count ?? 0, i18n.language)} {t("discovery.results").toLowerCase()}</p><Badge variant="outline">GitHub Search API</Badge></div>
              <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{searchResults.map((repository) => <RepositoryCard key={repository.full_name} repository={repository} />)}</div>
            </>
          )}
        </TabsContent>
      </Tabs>

      <Card className="surface p-5 sm:p-6">
        <h2 className="font-semibold">{t("repositories.addByUrl")}</h2>
        <p className="mt-1 text-sm text-muted-foreground">{t("errors.invalidUrl")}</p>
        <form className="mt-5 flex flex-col gap-3 sm:flex-row" onSubmit={handleSubmit((values) => addRepository.mutate(values))}>
          <div className="flex-1"><Input id="add-repo" {...register("url")} placeholder={t("repositories.addPlaceholder")} aria-invalid={Boolean(errors.url)} />{errors.url && <p className="mt-1.5 text-xs text-destructive">{t("errors.invalidUrl")}</p>}</div>
          <Button type="submit" disabled={isSubmitting || addRepository.isPending}>{addRepository.isPending ? t("common.saving") : t("common.add")}</Button>
        </form>
        {addError && <p role="alert" className="mt-3 text-sm text-destructive">{addError}</p>}
      </Card>
    </div>
  );
}
