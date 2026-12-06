import { useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowUpRight, CheckCircle2, Clock3, FileCode2, GitCommitHorizontal, GitMerge, GitPullRequest, MessageSquare, RefreshCw, Users } from "lucide-react";
import { PageHeader } from "@/components/common/page-header";
import { EmptyState, ErrorState, LoadingState } from "@/components/common/states";
import { RepositoryPicker } from "@/components/common/repository-picker";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { api, queryString } from "@/lib/api";
import { formatDate, relativeTime } from "@/lib/utils";
import type { Commit, PullRequest } from "@/types";

export function PullRequestsPage() {
  const { t, i18n } = useTranslation();
  const [params, setParams] = useSearchParams();
  const [repository, setRepository] = useState(params.get("repo") ?? "");
  const [state, setState] = useState("open");
  const [sort, setSort] = useState("updated");
  const [owner, repo] = repository.split("/");
  const pulls = useQuery({
    queryKey: ["pulls", owner, repo, state, sort],
    queryFn: () => api<{ items: PullRequest[]; count: number }>(`/repositories/${owner}/${repo}/pulls${queryString({ state, sort, per_page: 50 })}`),
    enabled: Boolean(owner && repo),
  });
  const changeRepository = (value: string) => { setRepository(value); setParams(value ? { repo: value } : {}); };

  return (
    <div className="space-y-7">
      <PageHeader title={t("pulls.title")} description={t("pulls.description")} />
      <Card className="surface p-4"><div className="grid gap-3 md:grid-cols-[1.2fr_.7fr_.7fr_auto]"><RepositoryPicker value={repository} onChange={changeRepository} /><Select value={state} onChange={(event) => setState(event.target.value)}><option value="open">Open</option><option value="closed">Closed</option><option value="all">{t("common.all")}</option></Select><Select value={sort} onChange={(event) => setSort(event.target.value)}><option value="updated">{t("common.updated")}</option><option value="created">{t("common.created")}</option><option value="popularity">Popularity</option><option value="long-running">Long running</option></Select><Button variant="outline" size="icon" onClick={() => void pulls.refetch()}><RefreshCw className={pulls.isFetching ? "animate-spin" : ""} /></Button></div></Card>
      {!repository ? <EmptyState title={t("repositories.title")} /> : pulls.isLoading ? <LoadingState /> : pulls.error ? <ErrorState error={pulls.error as Error} onRetry={() => void pulls.refetch()} /> : !pulls.data?.items.length ? <EmptyState title={t("common.noResults")} /> : (
        <div className="space-y-3">{pulls.data.items.map((pull) => {
          const large = (pull.changed_files ?? 0) > 20 || (pull.additions ?? 0) + (pull.deletions ?? 0) > 800;
          const missingDescription = !pull.body?.trim();
          const missingTests = (pull.changed_files ?? 0) > 0 && !pull.body?.toLowerCase().includes("test");
          const conflict = pull.mergeable === false || pull.mergeable_state === "dirty";
          const bottleneck = pull.state === "open" && Date.now() - new Date(pull.updated_at).getTime() > 7 * 86_400_000;
          return <Card key={pull.number} className="surface-hover p-5"><div className="flex gap-4"><GitPullRequest className={`mt-1 size-5 shrink-0 ${pull.state === "open" ? "text-success" : "text-muted-foreground"}`} /><div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><Link to={`/pull-requests/${owner}/${repo}/${pull.number}`} className="font-semibold hover:text-primary">{pull.title}</Link>{pull.draft && <Badge variant="secondary">{t("pulls.draft")}</Badge>}{large && <Badge variant="warning">{t("pulls.largePr")}</Badge>}{missingDescription && <Badge variant="info">{t("pulls.missingDescription")}</Badge>}{missingTests && <Badge variant="warning">{t("pulls.missingTests")}</Badge>}{conflict && <Badge variant="danger">{t("pulls.conflict")}</Badge>}{bottleneck && <Badge variant="warning"><Clock3 className="size-3" />Review bottleneck</Badge>}</div><div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground"><span>#{pull.number} · {pull.user?.login}</span><span>{pull.head?.ref} → {pull.base?.ref}</span><span>{pull.changed_files ?? "—"} {t("pulls.changedFiles").toLowerCase()}</span><span>{relativeTime(pull.updated_at, i18n.language)}</span></div></div><a href={pull.html_url} target="_blank" rel="noreferrer" className="text-muted-foreground hover:text-primary"><ArrowUpRight className="size-4" /></a></div></Card>;
        })}</div>
      )}
    </div>
  );
}

type Review = { id: number; state: string; body?: string; user?: { login: string; avatar_url?: string }; submitted_at?: string; html_url: string };
type ChangedFile = { filename: string; status: string; additions: number; deletions: number; changes: number; patch?: string };

export function PullRequestDetailsPage() {
  const { owner = "", repo = "", number = "0" } = useParams();
  const { t, i18n } = useTranslation();
  const [reviewBody, setReviewBody] = useState("");
  const [reviewEvent, setReviewEvent] = useState("COMMENT");
  const queryClient = useQueryClient();
  const pull = useQuery({ queryKey: ["pull", owner, repo, number], queryFn: () => api<{ pull_request: PullRequest }>(`/repositories/${owner}/${repo}/pulls/${number}`) });
  const files = useQuery({ queryKey: ["pull-files", owner, repo, number], queryFn: () => api<{ items: ChangedFile[] }>(`/repositories/${owner}/${repo}/pulls/${number}/files`) });
  const commits = useQuery({ queryKey: ["pull-commits", owner, repo, number], queryFn: () => api<{ items: Commit[] }>(`/repositories/${owner}/${repo}/pulls/${number}/commits`) });
  const reviews = useQuery({ queryKey: ["pull-reviews", owner, repo, number], queryFn: () => api<{ items: Review[] }>(`/repositories/${owner}/${repo}/pulls/${number}/reviews`) });
  const submitReview = useMutation({
    mutationFn: () => api(`/repositories/${owner}/${repo}/pulls/${number}/reviews`, { method: "POST", body: { body: reviewBody, event: reviewEvent } }),
    onSuccess: async () => { setReviewBody(""); await queryClient.invalidateQueries({ queryKey: ["pull-reviews", owner, repo, number] }); },
  });

  return (
    <div className="space-y-7">
      <PageHeader title={pull.data?.pull_request?.title || `#${number}`} description={`${owner}/${repo} · #${number}`} actions={pull.data?.pull_request?.html_url && <Button asChild><a href={pull.data.pull_request.html_url} target="_blank" rel="noreferrer">GitHub<ArrowUpRight /></a></Button>} />
      {pull.isLoading ? <LoadingState /> : pull.error ? <ErrorState error={pull.error as Error} onRetry={() => void pull.refetch()} /> : pull.data ? (
        <>
          <div className="flex flex-wrap gap-2">{pull.data.pull_request.draft && <Badge variant="secondary">{t("pulls.draft")}</Badge>}<Badge variant={pull.data.pull_request.mergeable === false ? "danger" : "success"}><GitMerge className="size-3" />{t("pulls.mergeability")}: {pull.data.pull_request.mergeable_state || (pull.data.pull_request.mergeable ? "mergeable" : "unknown")}</Badge><Badge variant="outline">{pull.data.pull_request.changed_files ?? "—"} {t("pulls.changedFiles")}</Badge><Badge variant="outline">{pull.data.pull_request.commits ?? "—"} {t("pulls.commits")}</Badge></div>
          <Card className="surface p-6"><p className="whitespace-pre-wrap text-sm leading-7">{pull.data.pull_request.body || t("pulls.missingDescription")}</p><div className="mt-6 flex flex-wrap gap-2">{pull.data.pull_request.labels?.map((label) => <Badge key={label.name} variant="secondary">{label.name}</Badge>)}</div></Card>
          <Tabs defaultValue="files">
            <TabsList><TabsTrigger value="files">{t("pulls.files")}</TabsTrigger><TabsTrigger value="commits">{t("pulls.commits")}</TabsTrigger><TabsTrigger value="reviews">{t("pulls.reviews")}</TabsTrigger></TabsList>
            <TabsContent value="files"><Card className="surface overflow-hidden">{files.data?.items.map((file) => <div key={file.filename} className="flex items-center gap-3 border-b border-border p-4 last:border-0"><FileCode2 className="size-4 text-muted-foreground" /><span className="min-w-0 flex-1 truncate font-mono text-xs">{file.filename}</span><Badge variant="outline">{file.status}</Badge><span className="text-xs text-success">+{file.additions}</span><span className="text-xs text-danger">−{file.deletions}</span></div>)}</Card></TabsContent>
            <TabsContent value="commits"><Card className="surface overflow-hidden">{commits.data?.items.map((commit) => <div key={commit.sha} className="flex items-start gap-3 border-b border-border p-4 last:border-0"><GitCommitHorizontal className="mt-1 size-4 text-primary" /><div className="min-w-0 flex-1"><p className="truncate text-sm font-medium">{commit.commit?.message}</p><p className="mt-1 text-xs text-muted-foreground">{commit.sha.slice(0, 7)} · {commit.commit?.author?.name} · {formatDate(commit.commit?.author?.date, i18n.language)}</p></div></div>)}</Card></TabsContent>
            <TabsContent value="reviews"><div className="space-y-4"><Card className="surface p-6"><h2 className="font-semibold">{t("pulls.review")}</h2><Textarea value={reviewBody} onChange={(event) => setReviewBody(event.target.value)} className="mt-4" placeholder={t("pulls.reviewComment")} /><div className="mt-3 flex flex-col gap-3 sm:flex-row"><Select value={reviewEvent} onChange={(event) => setReviewEvent(event.target.value)} className="sm:w-48"><option value="COMMENT">{t("pulls.reviewComment")}</option><option value="APPROVE">{t("pulls.approve")}</option><option value="REQUEST_CHANGES">{t("pulls.requestChanges")}</option></Select><Button onClick={() => submitReview.mutate()} disabled={!reviewBody.trim() && reviewEvent !== "APPROVE"}>{submitReview.isPending ? t("common.saving") : t("common.submit")}</Button></div>{submitReview.error && <p className="mt-2 text-sm text-destructive">{submitReview.error.message}</p>}</Card>{reviews.data?.items.map((review) => <Card key={review.id} className="surface p-5"><div className="flex items-center gap-3"><span className="grid size-8 place-items-center rounded-full bg-primary/10 text-xs font-bold text-primary">{review.user?.login.slice(0, 2).toUpperCase()}</span><div><p className="text-sm font-medium">{review.user?.login}</p><p className="text-xs text-muted-foreground">{review.state} · {formatDate(review.submitted_at, i18n.language)}</p></div><Badge className="ms-auto" variant={review.state === "APPROVED" ? "success" : "secondary"}>{review.state}</Badge></div>{review.body && <p className="mt-4 whitespace-pre-wrap text-sm leading-6 text-muted-foreground">{review.body}</p>}</Card>)}</div></TabsContent>
          </Tabs>
          <div className="grid gap-4 sm:grid-cols-3"><Card className="surface p-5"><Users className="size-5 text-primary" /><p className="mt-3 text-sm font-semibold">{t("pulls.reviewers")}</p><p className="mt-1 text-sm text-muted-foreground">{pull.data.pull_request.requested_reviewers?.map((reviewer) => reviewer.login).join(", ") || t("common.none")}</p></Card><Card className="surface p-5"><MessageSquare className="size-5 text-info" /><p className="mt-3 text-sm font-semibold">{t("pulls.reviews")}</p><p className="mt-1 text-sm text-muted-foreground">{reviews.data?.items.length ?? 0}</p></Card><Card className="surface p-5"><CheckCircle2 className="size-5 text-success" /><p className="mt-3 text-sm font-semibold">{t("pulls.checks")}</p><p className="mt-1 text-sm text-muted-foreground">GitHub checks available on the pull request page.</p></Card></div>
        </>
      ) : null}
    </div>
  );
}
