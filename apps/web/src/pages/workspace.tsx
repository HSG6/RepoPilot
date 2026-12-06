import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { FolderKanban, Settings, Users } from "lucide-react";
import { PageHeader } from "@/components/common/page-header";
import { EmptyState, ErrorState, LoadingState } from "@/components/common/states";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { api } from "@/lib/api";

type Workspace = { id: string; name: string; slug: string; description?: string; owner_id: string; created_at: string };
type Membership = { id: string; workspace_id: string; user_id: string; role: string };

export function WorkspacePage() {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const workspaces = useQuery({ queryKey: ["workspaces"], queryFn: () => api<{ items: Array<{ workspace: Workspace; role: string }> }>("/workspaces") });
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const create = useMutation({
    mutationFn: () => api<{ workspace: Workspace }>("/workspaces", { method: "POST", body: { name, description } }),
    onSuccess: async () => { setName(""); setDescription(""); await queryClient.invalidateQueries({ queryKey: ["workspaces"] }); },
  });
  return (
    <div className="space-y-7">
      <PageHeader title={t("workspace.title")} description={t("workspace.description")} />
      <div className="grid gap-6 xl:grid-cols-[1fr_22rem]">
        <div>{workspaces.isLoading ? <LoadingState /> : workspaces.error ? <ErrorState error={workspaces.error as Error} onRetry={() => void workspaces.refetch()} /> : !workspaces.data?.items.length ? <EmptyState title={t("common.empty")} description={t("workspace.description")} /> : <div className="grid gap-4 md:grid-cols-2">{workspaces.data.items.map((item) => <Card key={item.workspace.id} className="surface-hover p-5"><div className="flex items-start gap-3"><span className="grid size-10 place-items-center rounded-xl bg-primary/10 text-primary"><FolderKanban className="size-5" /></span><div className="min-w-0 flex-1"><h2 className="font-semibold">{item.workspace.name}</h2><p className="mt-1 text-xs text-muted-foreground">/{item.workspace.slug}</p></div><Badge variant="secondary">{t(`workspace.${item.role}`)}</Badge></div><p className="mt-4 min-h-10 text-sm leading-5 text-muted-foreground">{item.workspace.description || "No workspace description."}</p></Card>)}</div>}</div>
        <Card className="surface h-fit p-5"><h2 className="font-semibold">{t("workspace.create")}</h2><form className="mt-4 space-y-3" onSubmit={(event) => { event.preventDefault(); create.mutate(); }}><label className="block text-sm font-medium">{t("common.name")}<Input value={name} onChange={(event) => setName(event.target.value)} className="mt-2" required minLength={2} /></label><label className="block text-sm font-medium">{t("toolkit.projectDescription")}<Textarea value={description} onChange={(event) => setDescription(event.target.value)} className="mt-2 min-h-24" /></label><Button type="submit" disabled={create.isPending}>{create.isPending ? t("common.saving") : t("workspace.create")}</Button>{create.error && <p className="text-sm text-destructive">{create.error.message}</p>}</form></Card>
      </div>
    </div>
  );
}

export function WorkspaceSettingsPage() {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const workspaces = useQuery({ queryKey: ["workspaces"], queryFn: () => api<{ items: Array<{ workspace: Workspace; role: string }> }>("/workspaces") });
  const [workspaceId, setWorkspaceId] = useState("");
  const selected = workspaceId || workspaces.data?.items[0]?.workspace.id || "";
  const details = useQuery({
    queryKey: ["workspace", selected],
    queryFn: () => api<{ workspace: Workspace; members: Array<{ membership: Membership; user?: { id: string; name: string; email?: string; avatar_url?: string } }> }>(`/workspaces/${selected}`),
    enabled: Boolean(selected),
  });
  const [userId, setUserId] = useState("");
  const [role, setRole] = useState("member");
  const addMember = useMutation({
    mutationFn: () => api(`/workspaces/${selected}/members`, { method: "POST", body: { user_id: userId, role } }),
    onSuccess: async () => { setUserId(""); await queryClient.invalidateQueries({ queryKey: ["workspace", selected] }); },
  });
  return (
    <div className="space-y-7">
      <PageHeader title={t("workspace.settings")} description={t("workspace.description")} />
      <Card className="surface p-4"><Select value={selected} onChange={(event) => setWorkspaceId(event.target.value)}><option value="">Select workspace</option>{workspaces.data?.items.map((item) => <option key={item.workspace.id} value={item.workspace.id}>{item.workspace.name}</option>)}</Select></Card>
      {!selected ? <EmptyState title={t("workspace.title")} /> : details.isLoading ? <LoadingState /> : details.error ? <ErrorState error={details.error as Error} onRetry={() => void details.refetch()} /> : details.data ? (
        <Tabs defaultValue="members"><TabsList><TabsTrigger value="members"><Users className="me-2 size-4" />{t("workspace.members")}</TabsTrigger><TabsTrigger value="settings"><Settings className="me-2 size-4" />{t("workspace.settings")}</TabsTrigger></TabsList><TabsContent value="members"><div className="grid gap-6 xl:grid-cols-[1fr_22rem]"><Card className="surface overflow-hidden">{details.data.members.map((item) => <div key={item.membership.id} className="flex items-center gap-3 border-b border-border p-4 last:border-0"><span className="grid size-9 place-items-center rounded-full bg-primary/10 text-xs font-bold text-primary">{item.user?.name.slice(0, 2).toUpperCase()}</span><div className="min-w-0 flex-1"><p className="text-sm font-medium">{item.user?.name}</p><p className="text-xs text-muted-foreground">{item.user?.email}</p></div><Badge variant="secondary">{t(`workspace.${item.membership.role}`)}</Badge></div>)}</Card><Card className="surface h-fit p-5"><h2 className="font-semibold">Add member</h2><form className="mt-4 space-y-3" onSubmit={(event) => { event.preventDefault(); addMember.mutate(); }}><label className="block text-sm font-medium">User ID<Input value={userId} onChange={(event) => setUserId(event.target.value)} className="mt-2" required /></label><label className="block text-sm font-medium">{t("workspace.role")}<Select value={role} onChange={(event) => setRole(event.target.value)} className="mt-2"><option value="owner">{t("workspace.owner")}</option><option value="admin">{t("workspace.admin")}</option><option value="maintainer">{t("workspace.maintainer")}</option><option value="member">{t("workspace.member")}</option><option value="viewer">{t("workspace.viewer")}</option></Select></label><Button type="submit" disabled={addMember.isPending}>{t("common.add")}</Button>{addMember.error && <p className="text-sm text-destructive">{addMember.error.message}</p>}</form></Card></div></TabsContent><TabsContent value="settings"><Card className="surface p-6"><h2 className="font-semibold">{details.data.workspace.name}</h2><p className="mt-2 text-sm text-muted-foreground">/{details.data.workspace.slug}</p><div className="mt-6 grid gap-4 sm:grid-cols-2"><div className="rounded-xl border border-border p-4"><p className="text-xs text-muted-foreground">{t("workspace.collections")}</p><p className="mt-2 text-sm">Repository collections are configured through tracked repositories in this release.</p></div><div className="rounded-xl border border-border p-4"><p className="text-xs text-muted-foreground">{t("workspace.sharedReports")}</p><p className="mt-2 text-sm">Reports created with sharing enabled are visible to authorized workspace members.</p></div></div></Card></TabsContent></Tabs>
      ) : null}
    </div>
  );
}
