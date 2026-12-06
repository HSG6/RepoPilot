import { screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { DashboardPage } from "@/pages/dashboard";
import { jsonResponse, renderWithProviders } from "./render";

const dashboardPayload = {
  generated_at: "2026-01-01T12:00:00Z",
  period_days: 30,
  totals: { repositories: 1, stars: 12, forks: 3, open_issues_sampled: 4, open_pull_requests_sampled: 2 },
  repositories: [],
  favorites: [],
  contributors: [],
  health: [],
  recent_activity: [],
  errors: [],
};

describe("DashboardPage", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("renders real API metrics and data freshness", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(jsonResponse(dashboardPayload)));
    renderWithProviders(<DashboardPage />);
    expect(screen.getByRole("heading", { name: "Repository overview" })).toBeInTheDocument();
    await waitFor(() => expect(screen.getByText("Tracked repositories")).toBeInTheDocument());
    expect(screen.getByText("12")).toBeInTheDocument();
    expect(screen.getAllByText(/Data freshness/i).length).toBeGreaterThan(0);
  });

  it("renders a useful error state", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(jsonResponse({ error: { message: "GitHub unavailable" } }, 503)));
    renderWithProviders(<DashboardPage />);
    await waitFor(() => expect(screen.getByText("GitHub unavailable")).toBeInTheDocument());
  });
});
