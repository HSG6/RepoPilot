import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useMutation } from "@tanstack/react-query";
import { Bot, FileText, LockKeyhole, Sparkles, TriangleAlert } from "lucide-react";
import { PageHeader } from "@/components/common/page-header";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { api } from "@/lib/api";

type AIResult = { content: string; provider: string; model: string; ai_assisted: boolean; truncated: boolean; source_character_count: number };

export function AssistantPage() {
  const { t } = useTranslation();
  const [action, setAction] = useState("explain_structure");
  const [content, setContent] = useState("");
  const [privateContent, setPrivateContent] = useState(false);
  const [consent, setConsent] = useState(false);
  const [result, setResult] = useState<AIResult | null>(null);
  const generate = useMutation({
    mutationFn: () => api<AIResult>("/ai/assist", { method: "POST", body: { action, content, is_private: privateContent, consent_to_process: consent } }),
    onSuccess: (response) => setResult(response),
  });

  return (
    <div className="space-y-7">
      <PageHeader title={t("assistant.title")} description={t("assistant.description")} />
      <div className="grid gap-6 xl:grid-cols-[1fr_1fr]">
        <Card className="surface p-6">
          <div className="space-y-5">
            <label className="block text-sm font-medium">{t("assistant.action")}<Select value={action} onChange={(event) => setAction(event.target.value)} className="mt-2"><option value="explain_structure">Explain repository structure</option><option value="summarize_issue">Summarize an issue</option><option value="summarize_pull_request">Summarize a pull request</option><option value="draft_issue">Draft an issue</option><option value="draft_pull_request">Draft a pull request</option><option value="readme_suggestions">Suggest README improvements</option><option value="explain_ci">Explain CI output</option><option value="changelog_draft">Draft a changelog</option><option value="explain_commit">Explain a commit</option><option value="onboarding_suggestions">Suggest onboarding improvements</option></Select></label>
            <label className="block text-sm font-medium">{t("assistant.content")}<Textarea value={content} onChange={(event) => setContent(event.target.value)} className="mt-2 min-h-64" placeholder="Paste repository content, an issue, a pull request, or CI output…" /></label>
            <label className="flex items-center gap-3 rounded-xl border border-border p-4 text-sm"><input type="checkbox" checked={privateContent} onChange={(event) => { setPrivateContent(event.target.checked); if (!event.target.checked) setConsent(false); }} className="size-4 accent-[#256B50]" /><LockKeyhole className="size-4 text-primary" />This content is private</label>
            {privateContent && <label className="flex items-start gap-3 rounded-xl border border-warning/30 bg-warning/5 p-4 text-sm"><input type="checkbox" checked={consent} onChange={(event) => setConsent(event.target.checked)} className="mt-0.5 size-4 accent-[#256B50]" /><span className="leading-6">{t("assistant.consent")}</span></label>}
            <Button onClick={() => generate.mutate()} disabled={!content.trim() || (privateContent && !consent) || generate.isPending}><Sparkles />{generate.isPending ? t("assistant.generating") : t("assistant.generate")}</Button>
            {generate.error && <div className="rounded-xl border border-destructive/20 bg-destructive/5 p-4 text-sm text-destructive"><p className="font-semibold">{t("assistant.notConfigured")}</p><p className="mt-1">{generate.error.message}</p></div>}
          </div>
        </Card>
        <Card className="surface min-h-[480px] p-6">
          <div className="flex items-center gap-3"><span className="grid size-10 place-items-center rounded-xl bg-primary/10 text-primary"><Bot className="size-5" /></span><div><h2 className="font-semibold">RepoPilot Assistant</h2><p className="text-xs text-muted-foreground">Provider-independent interface</p></div></div>
          {result ? <div className="mt-6"><Badge variant="warning" className="mb-4"><TriangleAlert className="size-3" />{t("assistant.aiLabel")}</Badge><div className="whitespace-pre-wrap text-sm leading-7 text-muted-foreground">{result.content}</div><div className="mt-6 flex flex-wrap gap-2 text-xs text-muted-foreground"><Badge variant="outline">{result.provider}</Badge><Badge variant="outline">{result.model}</Badge>{result.truncated && <Badge variant="outline">Input truncated</Badge>}</div></div> : <div className="grid min-h-80 place-items-center text-center"><div><FileText className="mx-auto size-10 text-muted-foreground/50" /><p className="mt-4 text-sm text-muted-foreground">Generated content appears here.</p></div></div>}
        </Card>
      </div>
    </div>
  );
}
