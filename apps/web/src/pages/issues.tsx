import { useMemo, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowUpRight, CircleDot, MessageSquare, Plus, RefreshCw, Tag, User } from "lucide-react";
import { PageHeader } from "@/components/common/page-header";
import { EmptyState, ErrorState, LoadingState } from "@/components/common/states";
import { RepositoryPicker } from "@/components/common/repository-picker";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { api, queryString } from "@/lib/api";
import { formatDate, relativeTime } from "@/lib/utils";
import type { Issue } from "@/types";

export function IssuesPage() {
  const { t, i18n } = useTranslation();
  const [params, setParams] = useSearchParams();
  const [repository, setRepository] = useState(params.get("repo") ?? "");
  const [state, setState] = useState("open");
  const [labels, setLabels] = useState("");
  const [sort, setSort] = useState("updated");
  const queryClient = useQueryClient();
  const [owner, repo] = repository.split("/");

  const issues = useQuery({
    queryKey: ["issues", owner, repo, state, labels, sort],
    queryFn: () => api<{ items: Issue[]; count: number }>(`/repositories/${owner}/${repo}/issues${queryString({ state, labels, sort, per_page: 50 })}`),
    enabled: Boolean(owner && repo),
  });
  const createIssue = useMutation({
    mutationFn: (payload: { title: string; body: string }) => api(`/repositories/${owner}/${repo}/issues`, { method: "POST", body: payload }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["issues"] }),
  });
  const [newIssue, setNewIssue] = useState({ title: "", body: "" });

  const staleCount = useMemo(() => (issues.data?.items ?? []).filter((issue) => {
    const updated = new Date(issue.updated_at).getTime();
    return Date.now() - updated > 30 * 86_400_000;
  }).length, [issues.data]);
  const missingInfoCount = useMemo(() => (issues.data?.items ?? []).filter((issue) => (issue.body?.trim().length ?? 0) < 30).length, [issues.data]);

  const changeRepository = (value: string) => {
    setRepository(value);
    setParams(value ? { repo: value } : {});
  };

  return (
    <div className="space-y-7">
      <PageHeader title={t("issues.title")} description={t("issues.description")} actions={repository && <Dialog><DialogTrigger asChild><Button><Plus />{t("issues.create")}</Button></DialogTrigger><DialogContent><DialogHeader><DialogTitle>{t("issues.create")}</DialogTitle><DialogDescription>{repository}</DialogDescription></DialogHeader><form onSubmit={(event) => { event.preventDefault(); createIssue.mutate(newIssue, { onSuccess: () => setNewIssue({ title: "", body: "" }) }); }} className="space-y-4"><label className="block text-sm font-medium">{t("common.name")}<Input value={newIssue.title} onChange={(event) => setNewIssue({ ...newIssue, title: event.target.value })} required minLength={3} className="mt-2" /></label><label className="block text-sm font-medium">{t("issues.body")}<Textarea value={newIssue.body} onChange={(event) => setNewIssue({ ...newIssue, body: event.target.value })} className="mt-2" /></label><DialogFooter><Button type="submit" disabled={createIssue.isPending || newIssue.title.length < 3}>{createIssue.isPending ? t("common.saving") : t("common.submit")}</Button></DialogFooter></form></DialogContent></Dialog>} />
      <Card className="surface p-4">
        <div className="grid gap-3 md:grid-cols-[1.2fr_.7fr_.8fr_.7fr_auto]">
          <RepositoryPicker value={repository} onChange={changeRepository} />
          <Select value={state} onChange={(event) => setState(event.target.value)} aria-label={t("issues.state")}><option value="open">Open</option><option value="closed">Closed</option><option value="all">{t("common.all")}</option></Select>
          <Input value={labels} onChange={(event) => setLabels(event.target.value)} placeholder={t("issues.labels")} aria-label={t("issues.labels")} />
          <Select value={sort} onChange={(event) => setSort(event.target.value)} aria-label={t("issues.sort")}><option value="updated">{t("common.updated")}</option><option value="created">{t("common.created")}</option><option value="comments">Comments</option></Select>
          <Button variant="outline" size="icon" onClick={() => void issues.refetch()} aria-label={t("common.refresh")}><RefreshCw className={issues.isFetching ? "animate-spin" : ""} /></Button>
        </div>
        {repository && <div className="mt-4 flex flex-wrap gap-2 text-xs"><Badge variant="warning">{t("issues.stale")}: {staleCount}</Badge><Badge variant="info">{t("issues.missingInfo")}: {missingInfoCount}</Badge><span className="ms-auto self-center text-muted-foreground">{t("common.source")}: GitHub REST API</span></div>}
      </Card>

      {!repository ? <EmptyState title={t("repositories.title")} description={t("repositories.description")} /> : issues.isLoading ? <LoadingState /> : issues.error ? <ErrorState error={issues.error as Error} onRetry={() => void issues.refetch()} /> : !issues.data?.items.length ? <EmptyState title={t("common.noResults")} /> : (
        <div className="surface overflow-hidden">
          {issues.data.items.map((issue) => {
            const stale = Date.now() - new Date(issue.updated_at).getTime() > 30 * 86_400_000;
            const missing = (issue.body?.trim().length ?? 0) < 30;
            return (
              <article key={issue.number} className="border-b border-border p-5 last:border-0 hover:bg-muted/25">
                <div className="flex gap-4">
                  <CircleDot className={`mt-1 size-5 shrink-0 ${issue.state === "open" ? "text-success" : "text-[#A7A9AC]"}`} />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-start gap-2"><Link to={`/issues/${owner}/${repo}/${issue.number}`} className="font-semibold hover:text-primary">{issue.title}</Link>{issue.labels?.map((label) => <Badge key={label.name} variant="secondary"><Tag className="size-3" />{label.name}</Badge>)}{stale && <Badge variant="warning">{t("issues.stale")}</Badge>}{missing && <Badge variant="info">{t("issues.missingInfo")}</Badge>}</div>
                    <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground"><span className="inline-flex items-center gap-1"><User className="size-3" />{issue.user?.login}</span><span className="inline-flex items-center gap-1"><MessageSquare className="size-3" />{issue.comments ?? 0}</span><span title={formatDate(issue.updated_at, i18n.language)}>{relativeTime(issue.updated_at, i18n.language)}</span><span>#{issue.number}</span></div>
                  </div>
                  <a href={issue.html_url} target="_blank" rel="noreferrer" className="text-muted-foreground hover:text-primary" aria-label={t("issues.openInGithub")}><ArrowUpRight className="size-4" /></a>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}

type IssueComment = { id: number; body: string; user?: { login: string; avatar_url?: string }; created_at: string; html_url: string };

export function IssueDetailsPage() {
  const { owner = "", repo = "", number = "0" } = useParams();
  const { t, i18n } = useTranslation();
  const [comment, setComment] = useState("");
  const queryClient = useQueryClient();
  const issue = useQuery({ queryKey: ["issue", owner, repo, number], queryFn: () => api<{ issue: Issue }>(`/repositories/${owner}/${repo}/issues/${number}`) });
  const comments = useQuery({ queryKey: ["issue-comments", owner, repo, number], queryFn: () => api<{ items: IssueComment[] }>(`/repositories/${owner}/${repo}/issues/${number}/comments`) });
  const addComment = useMutation({
    mutationFn: () => api(`/repositories/${owner}/${repo}/issues/${number}/comments`, { method: "POST", body: { body: comment } }),
    onSuccess: async () => { setComment(""); await queryClient.invalidateQueries({ queryKey: ["issue-comments", owner, repo, number] }); },
  });

  return (
    <div className="space-y-7">
      <PageHeader title={issue.data?.issue?.title || `#${number}`} description={`${owner}/${repo} · #${number}`} actions={issue.data?.issue?.html_url && <Button asChild><a href={issue.data.issue.html_url} target="_blank" rel="noreferrer">{t("issues.openInGithub")}<ArrowUpRight /></a></Button>} />
      {issue.isLoading ? <LoadingState /> : issue.error ? <ErrorState error={issue.error as Error} onRetry={() => void issue.refetch()} /> : issue.data ? (
        <div className="grid gap-6 xl:grid-cols-[1fr_20rem]">
          <div className="space-y-6">
            <Card className="surface p-6"><p className="whitespace-pre-wrap text-sm leading-7">{issue.data.issue.body || "No description provided."}</p><div className="mt-6 flex flex-wrap gap-2">{issue.data.issue.labels?.map((label) => <Badge key={label.name} variant="secondary">{label.name}</Badge>)}</div></Card>
            <Card className="surface p-6"><h2 className="font-semibold">{t("issues.activity")}</h2><div className="mt-5 space-y-5">{comments.data?.items.map((item) => <div key={item.id} className="flex gap-3"><span className="grid size-8 shrink-0 place-items-center rounded-full bg-primary/10 text-xs font-bold text-primary">{item.user?.login.slice(0, 2).toUpperCase()}</span><div><p className="text-sm font-medium">{item.user?.login}</p><p className="mt-1 whitespace-pre-wrap text-sm leading-6 text-muted-foreground">{item.body}</p><p className="mt-1 text-xs text-muted-foreground">{formatDate(item.created_at, i18n.language)}</p></div></div>)}</div></Card>
            <Card className="surface p-6"><h2 className="font-semibold">{t("issues.comment")}</h2><Textarea value={comment} onChange={(event) => setComment(event.target.value)} className="mt-4" placeholder={t("issues.comment")} /><Button className="mt-3" onClick={() => addComment.mutate()} disabled={!comment.trim() || addComment.isPending}>{addComment.isPending ? t("common.saving") : t("common.submit")}</Button>{addComment.error && <p className="mt-2 text-sm text-destructive">{addComment.error.message}</p>}</Card>
          </div>
          <Card className="surface h-fit p-5"><h2 className="font-semibold">{t("common.details")}</h2><dl className="mt-4 space-y-3 text-sm"><div><dt className="text-xs text-muted-foreground">{t("common.status")}</dt><dd>{issue.data.issue.state}</dd></div><div><dt className="text-xs text-muted-foreground">{t("issues.assignee")}</dt><dd>{issue.data.issue.assignees?.map((item) => item.login).join(", ") || t("common.none")}</dd></div><div><dt className="text-xs text-muted-foreground">{t("issues.milestone")}</dt><dd>{issue.data.issue.milestone?.title || t("common.none")}</dd></div><div><dt className="text-xs text-muted-foreground">{t("common.updated")}</dt><dd>{formatDate(issue.data.issue.updated_at, i18n.language)}</dd></div></dl></Card>
        </div>
      ) : null}
    </div>
  );
}
