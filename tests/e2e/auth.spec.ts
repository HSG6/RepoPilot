import { expect, test } from "@playwright/test";
import { dashboardPayload, mockAuth, mockJson } from "./helpers";

test.describe("authentication boundaries", () => {
  test("protected pages show a sign-in prompt for anonymous visitors", async ({ page }) => {
    await mockAuth(page, false);
    await page.goto("/dashboard");
    await expect(page.getByRole("heading", { name: "Sign in to use this feature." })).toBeVisible();
    await expect(page.getByRole("link", { name: "Continue with GitHub" })).toBeVisible();
  });

  test("signed-in users reach the dashboard with server data", async ({ page }) => {
    await mockAuth(page, true);
    await mockJson(page, "**/api/v1/dashboard**", dashboardPayload);
    await mockJson(page, "**/api/v1/notifications**", { items: [] });

    await page.goto("/dashboard");

    await expect(page.getByRole("heading", { name: "Repository overview" })).toBeVisible();
    await expect(page.getByText("HSG6/RepoPilot").first()).toBeVisible();
    await expect(page.getByText("E2E Maintainer").first()).toBeVisible();
  });

  test("login page links to the server OAuth entry point", async ({ page }) => {
    await mockAuth(page, false);
    await page.goto("/login");
    const oauthLink = page.getByRole("link", { name: /Continue with GitHub/i });
    await expect(oauthLink).toHaveAttribute("href", "/api/v1/auth/github");
  });
});
