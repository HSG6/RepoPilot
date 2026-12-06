import { useTranslation } from "react-i18next";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Bell, CheckCheck } from "lucide-react";
import { Link } from "react-router-dom";
import { PageHeader } from "@/components/common/page-header";
import { EmptyState, ErrorState, LoadingState } from "@/components/common/states";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { api } from "@/lib/api";
import { formatDate } from "@/lib/utils";

type Notification = { id: string; title: string; body: string; category: string; is_read: boolean; action_url?: string; created_at: string };

export function NotificationsPage() {
  const { t, i18n } = useTranslation();
  const queryClient = useQueryClient();
  const notifications = useQuery({ queryKey: ["notifications"], queryFn: () => api<{ items: Notification[] }>("/notifications") });
  const read = useMutation({ mutationFn: (id: string) => api(`/notifications/${id}/read`, { method: "POST" }), onSuccess: () => queryClient.invalidateQueries({ queryKey: ["notifications"] }) });
  return (
    <div className="space-y-7">
      <PageHeader title={t("notifications.title")} description={t("notifications.description")} />
      {notifications.isLoading ? <LoadingState /> : notifications.error ? <ErrorState error={notifications.error as Error} onRetry={() => void notifications.refetch()} /> : !notifications.data?.items.length ? <EmptyState title={t("common.empty")} description={t("notifications.description")} /> : <div className="surface overflow-hidden">{notifications.data.items.map((notification) => <div key={notification.id} className="flex items-start gap-4 border-b border-border p-5 last:border-0"><span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary"><Bell className="size-4" /></span><div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><p className="font-semibold">{notification.title}</p>{!notification.is_read && <Badge>{t("notifications.unread")}</Badge>}</div><p className="mt-1 text-sm leading-6 text-muted-foreground">{notification.body}</p><p className="mt-2 text-xs text-muted-foreground">{formatDate(notification.created_at, i18n.language)}</p></div><div className="flex gap-2">{notification.action_url && <Button size="sm" variant="outline" asChild><Link to={notification.action_url}>{t("common.open")}</Link></Button>}{!notification.is_read && <Button size="sm" variant="ghost" onClick={() => read.mutate(notification.id)}><CheckCheck />{t("notifications.markRead")}</Button>}</div></div>)}</div>}
    </div>
  );
}
