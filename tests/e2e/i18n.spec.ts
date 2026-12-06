import { expect, test } from "@playwright/test";
import { mockAuth, mockJson } from "./helpers";

test.describe("internationalization", () => {
  test("switching to Arabic updates content and document direction", async ({ page }) => {
    await mockAuth(page);
    await page.goto("/");

    await expect(page.locator("html")).toHaveAttribute("dir", "ltr");
    await page.getByRole("button", { name: "Language" }).click();

    await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
    await expect(page.locator("html")).toHaveAttribute("lang", "ar");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "تحكّم بمشاريع GitHub الخاصة بك.",
    );
  });

  test("Arabic navigation remains usable in RTL mode", async ({ page }) => {
    await mockAuth(page);
    await mockJson(page, "**/api/v1/discovery/repositories**", {
      items: [],
      total_count: 0,
      incomplete_results: false,
      limit_disclosure: "GitHub Search results are limited by the GitHub API.",
    });
    await mockJson(page, "**/api/v1/discovery/issues**", {
      items: [],
      total_count: 0,
      limit_disclosure: "GitHub Search results are limited by the GitHub API.",
    });

    await page.goto("/discovery");
    await page.getByRole("button", { name: "اللغة" }).click();
    await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
    await expect(page.getByRole("heading", { name: "اكتشاف مفتوح المصدر" })).toBeVisible();
  });
});
