import { lazy, useEffect } from "react";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { MotionConfig } from "framer-motion";
import { useTranslation } from "react-i18next";
import { QueryClient, QueryClientProvider, useQuery } from "@tanstack/react-query";
import { AppShell } from "@/components/layout/app-shell";
import { AuthGuard } from "@/components/common/auth-guard";
import { LandingPage } from "@/pages/landing";
import { AuthCallbackPage, LoginPage } from "@/pages/auth";
import { api, setCsrfToken } from "@/lib/api";
import { useAuthStore } from "@/stores/auth";
import { useUIStore } from "@/stores/ui";

const DashboardPage = lazy(() =>
  import("@/pages/dashboard").then((module) => ({ default: module.DashboardPage })),
);
const RepositoriesPage = lazy(() =>
  import("@/pages/repositories").then((module) => ({ default: module.RepositoriesPage })),
);
const RepositoryDetailsPage = lazy(() =>
  import("@/pages/repository-details").then((module) => ({
    default: module.RepositoryDetailsPage,
  })),
);
const RepositoryHealthPage = lazy(() =>
  import("@/pages/repository-details").then((module) => ({
    default: module.RepositoryHealthPage,
  })),
);
const IssuesPage = lazy(() =>
  import("@/pages/issues").then((module) => ({ default: module.IssuesPage })),
);
const IssueDetailsPage = lazy(() =>
  import("@/pages/issues").then((module) => ({ default: module.IssueDetailsPage })),
);
const PullRequestsPage = lazy(() =>
  import("@/pages/pull-requests").then((module) => ({ default: module.PullRequestsPage })),
);
const PullRequestDetailsPage = lazy(() =>
  import("@/pages/pull-requests").then((module) => ({
    default: module.PullRequestDetailsPage,
  })),
);
const CommitsPage = lazy(() =>
  import("@/pages/analytics").then((module) => ({ default: module.CommitsPage })),
);
const ContributorsPage = lazy(() =>
  import("@/pages/analytics").then((module) => ({ default: module.ContributorsPage })),
);
const ReleasesPage = lazy(() =>
  import("@/pages/analytics").then((module) => ({ default: module.ReleasesPage })),
);
const DiscoveryPage = lazy(() =>
  import("@/pages/discovery").then((module) => ({ default: module.DiscoveryPage })),
);
const AutomationsPage = lazy(() =>
  import("@/pages/automations").then((module) => ({ default: module.AutomationsPage })),
);
const AutomationEditorPage = lazy(() =>
  import("@/pages/automations").then((module) => ({ default: module.AutomationEditorPage })),
);
const AssistantPage = lazy(() =>
  import("@/pages/assistant").then((module) => ({ default: module.AssistantPage })),
);
const ReportsPage = lazy(() =>
  import("@/pages/reports").then((module) => ({ default: module.ReportsPage })),
);
const ReportDetailsPage = lazy(() =>
  import("@/pages/reports").then((module) => ({ default: module.ReportDetailsPage })),
);
const WorkspacePage = lazy(() =>
  import("@/pages/workspace").then((module) => ({ default: module.WorkspacePage })),
);
const WorkspaceSettingsPage = lazy(() =>
  import("@/pages/workspace").then((module) => ({
    default: module.WorkspaceSettingsPage,
  })),
);
const ToolkitPage = lazy(() =>
  import("@/pages/toolkit").then((module) => ({ default: module.ToolkitPage })),
);
const PluginsPage = lazy(() =>
  import("@/pages/plugins").then((module) => ({ default: module.PluginsPage })),
);
const SettingsPage = lazy(() =>
  import("@/pages/settings").then((module) => ({ default: module.SettingsPage })),
);
const NotificationsPage = lazy(() =>
  import("@/pages/notifications").then((module) => ({ default: module.NotificationsPage })),
);
const AboutPage = lazy(() =>
  import("@/pages/static").then((module) => ({ default: module.AboutPage })),
);
const ApiStatusPage = lazy(() =>
  import("@/pages/static").then((module) => ({ default: module.ApiStatusPage })),
);
const ChangelogPage = lazy(() =>
  import("@/pages/static").then((module) => ({ default: module.ChangelogPage })),
);
const DocumentationPage = lazy(() =>
  import("@/pages/static").then((module) => ({ default: module.DocumentationPage })),
);
const NotFoundPage = lazy(() =>
  import("@/pages/static").then((module) => ({ default: module.NotFoundPage })),
);
const PrivacyPage = lazy(() =>
  import("@/pages/static").then((module) => ({ default: module.PrivacyPage })),
);
const RoadmapPage = lazy(() =>
  import("@/pages/static").then((module) => ({ default: module.RoadmapPage })),
);
const TermsPage = lazy(() =>
  import("@/pages/static").then((module) => ({ default: module.TermsPage })),
);

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { staleTime: 30_000, retry: 1, refetchOnWindowFocus: false },
    mutations: { retry: 0 },
  },
});

function AppBootstrap() {
  const { i18n } = useTranslation();
  const setUser = useAuthStore((state) => state.setUser);
  const theme = useUIStore((state) => state.theme);
  const { data } = useQuery({
    queryKey: ["auth", "me"],
    queryFn: () => api<{ authenticated: boolean; user: { id: string; name: string; email: string | null; avatar_url: string | null; locale: string; scopes: string[]; csrf_token?: string | null } | null }>("/auth/me"),
    retry: false,
    staleTime: 60_000,
  });

  useEffect(() => {
    if (!data) return;
    setUser(data.authenticated ? data.user : null);
    setCsrfToken(data.user?.csrf_token ?? null);
  }, [data, setUser]);

  useEffect(() => {
    const language = i18n.language.startsWith("ar") ? "ar" : "en";
    document.documentElement.lang = language;
    document.documentElement.dir = language === "ar" ? "rtl" : "ltr";
  }, [i18n.language]);

  useEffect(() => {
    const root = document.documentElement;
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const apply = () => {
      const dark = theme === "dark" || (theme === "system" && media.matches);
      root.classList.toggle("dark", dark);
    };
    apply();
    media.addEventListener("change", apply);
    return () => media.removeEventListener("change", apply);
  }, [theme]);

  return null;
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <MotionConfig reducedMotion="user">
        <BrowserRouter>
          <AppBootstrap />
          <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/auth/callback" element={<AuthCallbackPage />} />
            <Route element={<AppShell />}>
              <Route path="/dashboard" element={<AuthGuard><DashboardPage /></AuthGuard>} />
              <Route path="/repositories" element={<RepositoriesPage />} />
              <Route path="/repositories/:owner/:repo" element={<RepositoryDetailsPage />} />
              <Route path="/repositories/:owner/:repo/health" element={<RepositoryHealthPage />} />
              <Route path="/issues" element={<IssuesPage />} />
              <Route path="/issues/:owner/:repo/:number" element={<IssueDetailsPage />} />
              <Route path="/pull-requests" element={<PullRequestsPage />} />
              <Route path="/pull-requests/:owner/:repo/:number" element={<PullRequestDetailsPage />} />
              <Route path="/contributors" element={<ContributorsPage />} />
              <Route path="/commits" element={<CommitsPage />} />
              <Route path="/releases" element={<ReleasesPage />} />
              <Route path="/discovery" element={<DiscoveryPage />} />
              <Route path="/automations" element={<AuthGuard><AutomationsPage /></AuthGuard>} />
              <Route path="/automations/:id" element={<AuthGuard><AutomationEditorPage /></AuthGuard>} />
              <Route path="/assistant" element={<AuthGuard><AssistantPage /></AuthGuard>} />
              <Route path="/reports" element={<AuthGuard><ReportsPage /></AuthGuard>} />
              <Route path="/reports/:id" element={<AuthGuard><ReportDetailsPage /></AuthGuard>} />
              <Route path="/workspace" element={<AuthGuard><WorkspacePage /></AuthGuard>} />
              <Route path="/workspace/settings" element={<AuthGuard><WorkspaceSettingsPage /></AuthGuard>} />
              <Route path="/toolkit" element={<ToolkitPage />} />
              <Route path="/plugins" element={<AuthGuard><PluginsPage /></AuthGuard>} />
              <Route path="/notifications" element={<AuthGuard><NotificationsPage /></AuthGuard>} />
              <Route path="/settings" element={<AuthGuard><SettingsPage /></AuthGuard>} />
              <Route path="/documentation" element={<DocumentationPage />} />
              <Route path="/docs" element={<DocumentationPage />} />
              <Route path="/about" element={<AboutPage />} />
              <Route path="/roadmap" element={<RoadmapPage />} />
              <Route path="/changelog" element={<ChangelogPage />} />
              <Route path="/privacy" element={<PrivacyPage />} />
              <Route path="/terms" element={<TermsPage />} />
              <Route path="/api-status" element={<ApiStatusPage />} />
              <Route path="*" element={<NotFoundPage />} />
            </Route>
          </Routes>
        </BrowserRouter>
      </MotionConfig>
    </QueryClientProvider>
  );
}
