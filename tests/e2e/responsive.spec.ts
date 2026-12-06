import { expect, test } from "@playwright/test";
import { mockAuth, mockJson } from "./helpers";

test.describe("responsive navigation", () => {
  test("mobile menu opens on the landing page and navigates", async ({ page }) => {
    await mockAuth(page);
    await page.goto("/");

    const menuButton = page.getByRole("button", { name: "Open menu" });
    await expect(menuButton).toBeVisible();
    await menuButton.click();

    await expect(page.getByRole("link", { name: "Documentation" })).toBeVisible();
    await page.getByRole("link", { name: "Explore Dashboard" }).last().click();
    await expect(page).toHaveURL(/\/dashboard$/);
  });

  test("application sidebar is reachable on small screens", async ({ page }) => {
    await mockAuth(page);
    await mockJson(page, "**/api/v1/repositories**", { items: [], total_accessible: 0 });
    await mockJson(page, "**/api/v1/discovery/repositories**", {
      items: [],
      total_count: 0,
      incomplete_results: false,
      limit_disclosure: "GitHub Search results are limited by the GitHub API.",
    });
    await page.goto("/repositories");

    const menuButton = page.getByRole("button", { name: "Open menu" });
    await expect(menuButton).toBeVisible();
    await menuButton.click();

    await expect(page.getByRole("link", { name: "Repositories" }).first()).toBeVisible();
    await expect(page.getByRole("link", { name: "Discovery" }).first()).toBeVisible();
  });
});
