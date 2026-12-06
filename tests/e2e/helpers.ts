import type { Page } from "@playwright/test";

export const anonymousUser = { authenticated: false, user: null };

export const authenticatedUser = {
  authenticated: true,
  user: {
    id: "e2e-user",
    name: "E2E Maintainer",
    email: "maintainer@example.com",
    avatar_url: null,
    locale: "en",
    scopes: ["read:user", "user:email"],
    csrf_token: "e2e-csrf-token",
  },
};

export async function mockAuth(page: Page, authenticated = false) {
  await page.route("**/api/v1/auth/me", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify(authenticated ? authenticatedUser : anonymousUser),
    });
  });
}

export async function mockJson(page: Page, pattern: string, payload: unknown, status = 200) {
  await page.route(pattern, async (route) => {
    await route.fulfill({
      status,
      contentType: "application/json",
      body: JSON.stringify(payload),
    });
  });
}

export const dashboardPayload = {
  generated_at: "2026-12-06T12:00:00Z",
  period_days: 30,
  totals: {
    repositories: 2,
    stars: 42,
    forks: 7,
    open_issues_sampled: 5,
    open_pull_requests_sampled: 3,
  },
  repositories: [
    {
      id: "repo-1",
      full_name: "HSG6/RepoPilot",
      html_url: "https://github.com/HSG6/RepoPilot",
      stars: 42,
      forks: 7,
      open_issues_reported_by_github: 5,
      open_issues_sampled: 5,
      open_pull_requests_sampled: 3,
      recent_commits: [
        {
          sha: "abc1234",
          message: "Improve repository health visibility",
          author: { name: "Maintainer", date: "2026-12-05T10:00:00Z" },
          html_url: "https://github.com/HSG6/RepoPilot/commit/abc1234",
        },
      ],
      recent_releases: [],
      updated_at: "2026-12-05T10:00:00Z",
    },
  ],
  favorites: [],
  contributors: [{ login: "maintainer", contributions: 12 }],
  health: [{ repository: "HSG6/RepoPilot", score: 82, level: "good", findings: 2 }],
  recent_activity: [],
  errors: [],
};
