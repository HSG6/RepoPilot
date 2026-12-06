import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { ArrowUpRight, BookOpen, ShieldCheck } from "lucide-react";
import { PageHeader } from "@/components/common/page-header";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useSeo } from "@/hooks/use-seo";

function Article({ title, description, children }: { title: string; description: string; children: React.ReactNode }) {
  useSeo(title, description);
  return <div className="space-y-7"><PageHeader title={title} description={description} /><article className="surface mx-auto max-w-4xl space-y-8 p-6 text-sm leading-7 text-muted-foreground sm:p-10">{children}</article></div>;
}

export function DocumentationPage() {
  const { t } = useTranslation();
  const guides = [
    ["Quick start", "Install dependencies, configure the environment, apply migrations, and run the API and web app.", "/docs/guides/quick-start.md"],
    ["GitHub OAuth", "Register the callback URL, request least-privilege scopes, and connect an account securely.", "/docs/guides/github-oauth.md"],
    ["Architecture", "Understand the frontend, API, database, GitHub client, and extension boundaries.", "/docs/architecture/overview.md"],
    ["API reference", "Explore versioned REST endpoints and structured error responses.", "/api/docs"],
    ["Security", "Review authentication, token protection, authorization, and vulnerability reporting.", "/SECURITY.md"],
  ];
  return <Article title={t("static.docsTitle")} description={t("static.docsDescription")}><div className="grid gap-4 sm:grid-cols-2">{guides.map(([title, body, path]) => <Card key={title} className="surface-hover p-5"><BookOpen className="size-5 text-primary" /><h2 className="mt-4 font-semibold text-foreground">{title}</h2><p className="mt-2 leading-6">{body}</p>{path.startsWith("/api") ? <a className="mt-4 inline-flex items-center gap-1 font-medium text-primary" href={path}>{title}<ArrowUpRight className="size-3" /></a> : <code className="mt-4 block text-xs text-foreground">{path}</code>}</Card>)}</div><h2 className="text-lg font-semibold text-foreground">Local commands</h2><pre className="overflow-auto rounded-xl bg-[#17231D] p-5 text-xs leading-6 text-white/80">{`pnpm install\npython -m pip install -e ".[dev]"\npython -m alembic upgrade head\npnpm dev\npython -m uvicorn app.main:app --reload --app-dir apps/api`}</pre></Article>;
}

export function AboutPage() {
  const { t } = useTranslation();
  return <Article title={t("static.aboutTitle")} description={t("static.aboutDescription")}><p>RepoPilot is an independent open-source project by HSG6. It helps developers and maintainers understand repository health, manage contributions, and make maintenance work more transparent.</p><div className="rounded-xl border border-primary/20 bg-primary/5 p-5"><p className="font-semibold text-foreground">No affiliation claim</p><p className="mt-2">RepoPilot is not affiliated with or endorsed by GitHub. It uses GitHub's official APIs under their terms and permissions.</p></div><h2 className="text-lg font-semibold text-foreground">Principles</h2><ul className="list-disc space-y-2 ps-5"><li>Never invent repository metrics.</li><li>Explain calculations and evidence.</li><li>Keep credentials on the server.</li><li>Require explicit consent for consequential GitHub actions.</li><li>Make safe open-source development the default.</li></ul></Article>;
}

export function RoadmapPage() {
  const { t } = useTranslation();
  const items = [
    ["Now", "Core GitHub repository, issue, pull request, release, health, analytics, reports, workspaces, automations, and AI integration."],
    ["Next", "Scheduled worker execution, webhook event ingestion, richer saved filters, and signed shareable report links."],
    ["Later", "GraphQL batching, organization-level policy views, extension sandbox services, and more export formats."],
  ];
  return <Article title={t("static.roadmapTitle")} description={t("static.roadmapDescription")}><div className="space-y-4">{items.map(([phase, description], index) => <div key={phase} className="rounded-xl border border-border p-5"><Badge>{phase}</Badge><p className="mt-3 leading-7">{description}</p><p className="mt-2 text-xs text-muted-foreground">Priority {index + 1}</p></div>)}</div><p>Dates are intentionally not promised until maintainers and infrastructure capacity support them.</p></Article>;
}

export function ChangelogPage() {
  const { t } = useTranslation();
  return <Article title={t("static.changelogTitle")} description={t("static.changelogDescription")}><div className="space-y-8"><section><div className="flex items-center gap-3"><h2 className="text-xl font-semibold text-foreground">0.1.0</h2><Badge>Initial release</Badge></div><ul className="mt-4 list-disc space-y-2 ps-5"><li>React and TypeScript application shell with English and Arabic RTL support.</li><li>FastAPI REST API, SQLAlchemy models, Alembic migration, and structured errors.</li><li>GitHub OAuth, encrypted token persistence, repository, issue, pull request, commit, release, contributor, and discovery integrations.</li><li>Transparent health rules, reports and exports, automations, workspaces, plugins, AI assistant, and developer toolkit.</li><li>Automated backend and frontend tests plus CI configuration.</li></ul></section></div></Article>;
}

export function PrivacyPage() {
  const { t } = useTranslation();
  return <Article title={t("static.privacyTitle")} description={t("static.privacyDescription")}><h2 className="text-lg font-semibold text-foreground">Data collected</h2><p>When connected, RepoPilot stores your GitHub display name, email when available, avatar URL, OAuth scopes, encrypted access token, tracked repositories, settings, reports, automations, notifications, and audit events. Public repository data is read from GitHub when you request it and is not copied into a persistent repository store unless you track or report on it.</p><h2 className="text-lg font-semibold text-foreground">Why data is stored</h2><p>Account data authenticates requests and preserves your preferences. Repository references support dashboard and reporting views. Encrypted tokens are required to access authorized private repositories.</p><h2 className="text-lg font-semibold text-foreground">AI processing</h2><p>AI processing is optional. Private repository content is sent to an external provider only after explicit consent. Core features do not require an AI provider.</p><h2 className="text-lg font-semibold text-foreground">Disconnect and deletion</h2><p>Disconnecting from Settings revokes the GitHub token and removes server-side token access. Account deletion and database deletion procedures are documented in the repository privacy guide and require an authenticated request to the operator or deployment administrator.</p><h2 className="text-lg font-semibold text-foreground">Limitations</h2><p>RepoPilot is self-hosted software. The hosting operator determines infrastructure logs, backups, and network security. GitHub and configured AI providers have their own data processing terms.</p></Article>;
}

export function TermsPage() {
  const { t } = useTranslation();
  return <Article title={t("static.termsTitle")} description={t("static.termsDescription")}><h2 className="text-lg font-semibold text-foreground">Software license</h2><p>RepoPilot is distributed under the MIT License. The license in the repository governs use, modification, and distribution of the source code.</p><h2 className="text-lg font-semibold text-foreground">GitHub terms and permissions</h2><p>Your use of GitHub APIs and content remains subject to GitHub's terms. You are responsible for maintaining only the scopes you need and for actions performed through your authorized account.</p><h2 className="text-lg font-semibold text-foreground">Consequential actions</h2><p>RepoPilot does not automatically merge pull requests, close issues, or publish releases. Any future write operation requires explicit user action and server-side permission checks.</p><h2 className="text-lg font-semibold text-foreground">No warranty</h2><p>The software is provided without warranty, to the extent permitted by law. Repository health scores and AI-assisted content are informational and must be independently verified.</p></Article>;
}

export function NotFoundPage() {
  const { t } = useTranslation();
  return <div className="grid min-h-[60vh] place-items-center text-center"><div><p className="text-7xl font-bold tracking-[-0.08em] text-primary/20">404</p><h1 className="mt-3 text-2xl font-bold">{t("static.notFoundTitle")}</h1><p className="mt-2 text-muted-foreground">{t("static.notFoundDescription")}</p><Button className="mt-6" asChild><Link to="/">{t("landing.primaryCta")}</Link></Button></div></div>;
}

export function ApiStatusPage() {
  return <Article title="API status" description="RepoPilot API health and service information"><div className="flex items-center gap-3"><ShieldCheck className="size-6 text-success" /><p>Use the versioned health endpoint to verify API and database status.</p></div><pre className="rounded-xl bg-muted p-4 text-xs">GET /api/v1/health</pre><a href="/api/docs" className="inline-flex items-center gap-1 font-medium text-primary">Open API documentation<ArrowUpRight className="size-3" /></a></Article>;
}
