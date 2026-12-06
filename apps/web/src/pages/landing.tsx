import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { useTranslation } from "react-i18next";
import {
  ArrowRight,
  Bot,
  CheckCircle2,
  Code2,
  FileSearch,
  GitPullRequest,
  HeartHandshake,
  Search,
  ShieldCheck,
  Sparkles,
  Workflow,
} from "lucide-react";
import { PublicHeader } from "@/components/layout/public-header";
import { RepoPilotLogo } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useSeo } from "@/hooks/use-seo";

const featureIcons = [FileSearch, GitPullRequest, HeartHandshake, Workflow, Bot, ShieldCheck];

function FeatureVisual() {
  return (
    <div className="relative mx-auto w-full max-w-5xl">
      <div className="absolute -inset-8 rounded-[2rem] bg-primary/5 blur-3xl" />
      <div className="relative overflow-hidden rounded-2xl border border-border bg-card shadow-soft">
        <div className="flex h-12 items-center gap-2 border-b border-border bg-muted/40 px-4">
          <span className="size-2.5 rounded-full bg-[#E37A68]" /><span className="size-2.5 rounded-full bg-[#E4B65F]" /><span className="size-2.5 rounded-full bg-[#63B58B]" />
          <span className="mx-auto rounded-md bg-background px-16 py-1 text-[10px] text-muted-foreground">repopilot / overview</span>
        </div>
        <div className="grid min-h-[390px] grid-cols-12">
          <aside className="col-span-3 border-e border-border bg-muted/30 p-4">
            <RepoPilotLogo compact />
            <div className="mt-8 space-y-3">
              {["Overview", "Repositories", "Issues", "Pull Requests", "Contributors"].map((item, index) => (
                <div key={item} className={`flex items-center gap-2 rounded-lg px-2 py-2 text-[11px] ${index === 0 ? "bg-primary/10 font-semibold text-primary" : "text-muted-foreground"}`}>
                  <span className={`size-2 rounded-full ${index === 0 ? "bg-primary" : "bg-border"}`} />{item}
                </div>
              ))}
            </div>
          </aside>
          <div className="col-span-9 p-5 sm:p-7">
            <div className="flex items-start justify-between">
              <div><p className="text-[10px] font-semibold uppercase tracking-widest text-primary">Overview</p><h3 className="mt-1 text-xl font-bold">Repository pulse</h3></div>
              <Badge variant="outline">Interface preview</Badge>
            </div>
            <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
              {["Repositories", "Stars", "Open issues", "Open PRs"].map((label) => (
                <div key={label} className="rounded-xl border border-border bg-background p-4"><p className="text-[10px] text-muted-foreground">{label}</p><p className="mt-1 text-xl font-bold text-muted-foreground/50" aria-label="Loaded from the GitHub API">—</p></div>
              ))}
            </div>
            <div className="mt-4 grid gap-4 lg:grid-cols-5">
              <div className="rounded-xl border border-border p-4 lg:col-span-3">
                <div className="flex justify-between"><span className="text-xs font-semibold">Activity</span><span className="text-[9px] text-muted-foreground">Last 30 days</span></div>
                <svg viewBox="0 0 360 120" className="mt-4 w-full" role="img" aria-label="Illustrative activity chart">
                  <defs><linearGradient id="chart" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#256B50" stopOpacity=".24"/><stop offset="1" stopColor="#256B50" stopOpacity="0"/></linearGradient></defs>
                  <path d="M0 98 C30 92 38 70 68 76 S110 94 138 62 S180 44 202 58 S246 82 272 42 S325 28 360 16 V120 H0Z" fill="url(#chart)" />
                  <path d="M0 98 C30 92 38 70 68 76 S110 94 138 62 S180 44 202 58 S246 82 272 42 S325 28 360 16" fill="none" stroke="#256B50" strokeWidth="2.5" />
                </svg>
              </div>
              <div className="rounded-xl border border-border p-4 lg:col-span-2">
                <p className="text-xs font-semibold">Repository health</p>
                <div className="mt-5 flex items-center gap-4">
                  <div className="relative grid size-20 place-items-center rounded-full bg-[conic-gradient(#256B50_0_25%,#E3EAE5_25%_100%)] opacity-70"><div className="grid size-16 place-items-center rounded-full bg-card text-xs font-bold text-muted-foreground">API</div></div>
                  <div><p className="text-xs font-medium text-[#23875B]">Evidence-based</p><p className="mt-1 text-[10px] leading-4 text-muted-foreground">12 documented checks<br />Links to observable evidence</p></div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
      <p className="mt-3 text-center text-xs text-muted-foreground">Interface illustration only — no repository data is displayed. Live views are populated from GitHub API responses.</p>
    </div>
  );
}

export function LandingPage() {
  const { t } = useTranslation();
  useSeo("Repository intelligence", t("brand.description"), "/");
  const features = [
    [t("landing.healthTitle"), t("landing.healthDescription")],
    [t("landing.prTitle"), t("landing.prDescription")],
    [t("landing.contributorsTitle"), t("landing.contributorsDescription")],
    [t("landing.automationTitle"), t("landing.automationDescription")],
    [t("landing.aiTitle"), t("landing.aiDescription")],
    [t("landing.openSourceTitle"), t("landing.openSourceDescription")],
  ];
  return (
    <div className="min-h-screen bg-background">
      <PublicHeader />
      <main>
        <section className="relative overflow-hidden pb-20 pt-36 sm:pt-44">
          <div className="grid-fade absolute inset-0" />
          <div className="absolute left-1/2 top-16 size-[500px] -translate-x-1/2 rounded-full bg-primary/8 blur-3xl" />
          <div className="container relative text-center">
            <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: .5 }}>
              <Badge className="mb-6 gap-2 px-3 py-1.5"><Sparkles className="size-3.5" />{t("landing.badge")}</Badge>
              <h1 className="text-balance mx-auto max-w-4xl text-4xl font-extrabold leading-[1.08] tracking-[-0.05em] sm:text-6xl lg:text-7xl">{t("landing.heroTitle")}</h1>
              <p className="text-balance mx-auto mt-6 max-w-2xl text-base leading-7 text-muted-foreground sm:text-lg">{t("brand.description")}</p>
              <div className="mt-9 flex flex-col justify-center gap-3 sm:flex-row">
                <Button size="lg" asChild><Link to="/dashboard">{t("landing.primaryCta")}<ArrowRight /></Link></Button>
                <Button size="lg" variant="outline" asChild><a href="https://github.com/HSG6/RepoPilot" target="_blank" rel="noreferrer"><Code2 />{t("landing.secondaryCta")}</a></Button>
              </div>
              <div className="mt-6 flex flex-wrap justify-center gap-x-6 gap-y-2 text-xs text-muted-foreground">
                <span className="inline-flex items-center gap-1.5"><CheckCircle2 className="size-3.5 text-success" />Open-source MIT</span>
                <span className="inline-flex items-center gap-1.5"><ShieldCheck className="size-3.5 text-success" />Server-side tokens</span>
                <span className="inline-flex items-center gap-1.5"><Search className="size-3.5 text-success" />Real GitHub API data</span>
              </div>
            </motion.div>
            <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: .6, delay: .15 }} className="mt-16">
              <FeatureVisual />
            </motion.div>
          </div>
        </section>

        <section id="capabilities" className="border-y border-border bg-card py-24">
          <div className="container">
            <div className="mx-auto max-w-2xl text-center">
              <p className="eyebrow">Product capabilities</p>
              <h2 className="text-balance mt-3 text-3xl font-bold tracking-[-0.04em] sm:text-4xl">{t("landing.capabilitiesTitle")}</h2>
              <p className="mt-4 text-muted-foreground">{t("landing.capabilitiesDescription")}</p>
            </div>
            <div className="mt-14 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
              {features.map(([title, description], index) => {
                const Icon = featureIcons[index];
                return (
                  <motion.article key={title} initial={{ opacity: 0, y: 12 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: index * .04 }} className="surface surface-hover p-7">
                    <span className="grid size-11 place-items-center rounded-xl bg-primary/10 text-primary"><Icon className="size-5" /></span>
                    <h3 className="mt-5 text-lg font-semibold tracking-tight">{title}</h3>
                    <p className="mt-2 text-sm leading-6 text-muted-foreground">{description}</p>
                  </motion.article>
                );
              })}
            </div>
          </div>
        </section>

        <section id="health" className="py-24">
          <div className="container grid items-center gap-12 lg:grid-cols-2">
            <div>
              <p className="eyebrow">Transparent methodology</p>
              <h2 className="text-balance mt-3 text-3xl font-bold tracking-[-0.04em] sm:text-4xl">{t("landing.healthTitle")}</h2>
              <p className="mt-5 text-base leading-7 text-muted-foreground">{t("landing.healthDescription")}</p>
              <ul className="mt-7 space-y-3">
                {["README, license, contribution and security policy", "CI and test configuration evidence", "Observable issue, pull request and release activity", "Weighted rules, severity, evidence and recommendations"].map((item) => (
                  <li key={item} className="flex items-start gap-3 text-sm"><CheckCircle2 className="mt-0.5 size-4 shrink-0 text-primary" />{item}</li>
                ))}
              </ul>
            </div>
            <div className="surface p-6 sm:p-8">
              <div className="flex items-center justify-between"><div><p className="text-sm font-semibold">Repository health</p><p className="text-xs text-muted-foreground">Calculated for the selected repository</p></div><div className="text-end"><p className="text-xl font-bold text-primary">Evidence</p><p className="text-xs text-muted-foreground">linked to every result</p></div></div>
              <div className="mt-6 h-2 overflow-hidden rounded-full bg-muted"><div className="h-full w-full rounded-full bg-primary/20" /></div>
              <div className="mt-6 divide-y divide-border border-y border-border">
                {[{ label: "README presence", weight: 15 }, { label: "Continuous integration", weight: 12 }, { label: "Dependency update signals", weight: 4 }].map((item) => (
                  <div key={item.label} className="flex items-center gap-3 py-3"><span className="size-2 rounded-full bg-primary/40" /><span className="flex-1 text-sm">{item.label}</span><span className="text-xs text-muted-foreground">{item.weight} pts</span></div>
                ))}
              </div>
              <p className="mt-5 text-xs leading-5 text-muted-foreground">A hygiene indicator, not a security certification. Full methodology is available with every score.</p>
            </div>
          </div>
        </section>

        <section className="bg-[#17231D] py-24 text-white">
          <div className="container grid gap-12 lg:grid-cols-3">
            {[{ icon: Code2, title: t("landing.openSourceTitle"), body: t("landing.openSourceDescription") }, { icon: FileSearch, title: t("landing.docsTitle"), body: t("landing.docsDescription") }, { icon: HeartHandshake, title: t("landing.communityTitle"), body: t("landing.communityDescription") }].map((item) => (
              <div key={item.title}><item.icon className="size-7 text-[#9ED4BD]" /><h3 className="mt-5 text-xl font-semibold">{item.title}</h3><p className="mt-3 text-sm leading-6 text-white/65">{item.body}</p></div>
            ))}
          </div>
        </section>

        <section className="py-24">
          <div className="container">
            <div className="mx-auto max-w-2xl text-center"><p className="eyebrow">FAQ</p><h2 className="mt-3 text-3xl font-bold tracking-[-0.04em]">{t("landing.faqTitle")}</h2></div>
            <div className="mx-auto mt-12 grid max-w-4xl gap-4">
              {[
                ["Is RepoPilot affiliated with GitHub?", "No. RepoPilot is an independent open-source project that uses GitHub's official APIs under GitHub's terms."],
                ["Can public repositories be used without signing in?", "Yes. Public repository details and discovery remain available without authentication."],
                ["Are repository metrics invented?", "No. Dashboard values come from GitHub API responses. Health checks use documented observable rules and link to evidence."],
                ["Does the AI assistant send private code automatically?", "No. AI processing is optional and explicit consent is required before private content is sent to an external provider."],
              ].map(([question, answer]) => (
                <details key={question} className="surface group p-5"><summary className="cursor-pointer list-none font-semibold marker:content-none">{question}</summary><p className="mt-3 text-sm leading-6 text-muted-foreground">{answer}</p></details>
              ))}
            </div>
          </div>
        </section>

        <section className="border-t border-border bg-card py-20">
          <div className="container text-center"><h2 className="text-balance mx-auto max-w-3xl text-3xl font-bold tracking-[-0.04em] sm:text-4xl">{t("landing.finalTitle")}</h2><p className="mx-auto mt-4 max-w-xl text-muted-foreground">{t("landing.finalDescription")}</p><div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row"><Button size="lg" asChild><Link to="/dashboard">{t("landing.primaryCta")}<ArrowRight /></Link></Button><Button size="lg" variant="outline" asChild><a href="https://github.com/HSG6/RepoPilot" target="_blank" rel="noreferrer">{t("landing.secondaryCta")}</a></Button></div></div>
        </section>
      </main>
      <footer className="border-t border-border py-10">
        <div className="container flex flex-col items-center justify-between gap-5 sm:flex-row"><RepoPilotLogo /><p className="text-center text-xs text-muted-foreground">© {new Date().getFullYear()} HSG6 · {t("common.notAffiliated")}</p><div className="flex gap-5 text-xs text-muted-foreground"><Link to="/privacy">{t("static.privacyTitle")}</Link><Link to="/terms">{t("static.termsTitle")}</Link><a href="https://github.com/HSG6/RepoPilot" target="_blank" rel="noreferrer">GitHub</a></div></div>
      </footer>
    </div>
  );
}
