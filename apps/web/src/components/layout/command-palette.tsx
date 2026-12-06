import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { ArrowRight, Boxes, Command, Search } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { api, queryString } from "@/lib/api";
import { formatNumber } from "@/lib/utils";
import { primaryNavigation, secondaryNavigation } from "./navigation";

export function CommandPalette({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const [debounced, setDebounced] = useState("");

  useEffect(() => {
    const timer = window.setTimeout(() => setDebounced(query.trim()), 250);
    return () => window.clearTimeout(timer);
  }, [query]);

  useEffect(() => {
    if (!open) setQuery("");
  }, [open]);

  const navigation = useMemo(() => [...primaryNavigation, ...secondaryNavigation], []);
  const localResults = navigation.filter((item) => t(item.labelKey).toLowerCase().includes(query.toLowerCase()));
  const { data: remoteResults } = useQuery({
    queryKey: ["command-search", debounced],
    queryFn: () => api<{ items: Array<{ full_name: string; html_url: string; description?: string; stargazers_count?: number }> }>(
      `/discovery/repositories${queryString({ q: debounced, per_page: 6 })}`,
    ),
    enabled: debounced.length >= 2,
    staleTime: 30_000,
  });

  const go = (path: string) => {
    onOpenChange(false);
    navigate(path);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="top-[15%] max-w-xl translate-y-0 p-0">
        <DialogHeader className="border-b border-border p-4">
          <DialogTitle className="sr-only">{t("common.globalSearch")}</DialogTitle>
          <DialogDescription className="sr-only">{t("common.globalSearch")}</DialogDescription>
          <div className="relative">
            <Search className="absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              autoFocus
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={t("common.globalSearch")}
              className="h-11 border-0 bg-transparent ps-10 pe-12 shadow-none focus-visible:ring-0"
            />
            <kbd className="absolute end-3 top-1/2 -translate-y-1/2 rounded border border-border bg-muted px-1.5 py-0.5 text-[10px] text-muted-foreground">ESC</kbd>
          </div>
        </DialogHeader>
        <div className="max-h-[420px] overflow-y-auto p-2">
          {localResults.length > 0 && (
            <div className="mb-2">
              <p className="px-3 py-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Navigation</p>
              {localResults.map((item) => {
                const Icon = item.icon;
                return (
                  <button key={item.to} onClick={() => go(item.to)} className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-start text-sm hover:bg-muted">
                    <Icon className="size-4 text-muted-foreground" />
                    <span>{t(item.labelKey)}</span>
                    <ArrowRight className="ms-auto size-4 text-muted-foreground" />
                  </button>
                );
              })}
            </div>
          )}
          {remoteResults?.items && remoteResults.items.length > 0 && (
            <div>
              <p className="px-3 py-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">{t("discovery.results")}</p>
              {remoteResults.items.map((repository) => (
                <button
                  key={repository.full_name}
                  onClick={() => go(`/repositories/${repository.full_name}`)}
                  className="flex w-full items-start gap-3 rounded-lg px-3 py-2.5 text-start hover:bg-muted"
                >
                  <Boxes className="mt-0.5 size-4 text-primary" />
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-medium">{repository.full_name}</span>
                    <span className="block truncate text-xs text-muted-foreground">{repository.description || "GitHub repository"}</span>
                  </span>
                  {typeof repository.stargazers_count === "number" && (
                    <Badge variant="secondary" className="ms-auto shrink-0">{formatNumber(repository.stargazers_count)}</Badge>
                  )}
                </button>
              ))}
            </div>
          )}
          {query.length >= 2 && !remoteResults?.items?.length && (
            <div className="grid place-items-center px-6 py-12 text-center">
              <span className="grid size-11 place-items-center rounded-xl bg-muted"><Command className="size-5 text-muted-foreground" /></span>
              <p className="mt-3 text-sm font-medium">{t("common.noResults")}</p>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
