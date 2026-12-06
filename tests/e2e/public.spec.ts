import { expect, test } from "@playwright/test";
import { mockAuth, mockJson } from "./helpers";

test.describe("public experience", () => {
  test("landing page renders without fabricated statistics", async ({ page }) => {
    await mockAuth(page);
    const consoleErrors: string[] = [];
    page.on("console", (message) => {
      if (message.type() === "error") consoleErrors.push(message.text());
    });

    await page.goto("/");

    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "Take Control of Your GitHub Projects.",
    );
    await expect(page.getByRole("link", { name: /Explore Dashboard/i })).toBeVisible();
    await expect(page.getByText("Interface illustration only — no repository data is displayed.")).toBeVisible();
    await expect(page.getByText("12 documented checks").first()).toBeVisible();
    await expect(page.getByText("—").first()).toBeVisible();
    expect(consoleErrors).toEqual([]);
  });

  test("documentation and legal pages are reachable", async ({ page }) => {
    await mockAuth(page);
    await page.goto("/documentation");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();

    await page.goto("/privacy");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();

    await page.goto("/terms");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  });

  test("unknown routes render the not-found page", async ({ page }) => {
    await mockAuth(page);
    await page.goto("/this-route-does-not-exist");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  });

  test("public repository discovery works without authentication", async ({ page }) => {
    await mockAuth(page);
    await mockJson(page, "**/api/v1/discovery/repositories**", {
      items: [
        {
          id: 99,
          full_name: "HSG6/RepoPilot",
          name: "RepoPilot",
          html_url: "https://github.com/HSG6/RepoPilot",
          description: "Open-source repository intelligence.",
          stars: 42,
          stargazers_count: 42,
          forks: 7,
          forks_count: 7,
          topics: ["github", "open-source"],
          language: "TypeScript",
          private: false,
          updated_at: "2026-12-05T10:00:00Z",
        },
      ],
      total_count: 1,
      incomplete_results: false,
      limit_disclosure: "GitHub Search results are limited by the GitHub API.",
    });
    await mockJson(page, "**/api/v1/discovery/issues**", {
      items: [],
      total_count: 0,
      limit_disclosure: "GitHub Search results are limited by the GitHub API.",
    });

    await page.goto("/discovery");

    await expect(page.getByRole("heading", { name: "Open-source discovery" })).toBeVisible();
    await expect(page.getByRole("link", { name: "HSG6/RepoPilot" })).toBeVisible();
    await expect(page.getByText("Open-source repository intelligence.")).toBeVisible();
  });
});
