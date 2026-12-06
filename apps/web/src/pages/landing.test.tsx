import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import "@/i18n";
import { LandingPage } from "./landing";
import { renderWithProviders } from "@/test/render";

describe("LandingPage", () => {
  it("renders the product promise and primary calls to action", () => {
    renderWithProviders(<LandingPage />);
    expect(screen.getByRole("heading", { name: "Take Control of Your GitHub Projects." })).toBeInTheDocument();
    expect(screen.getAllByRole("link", { name: /Explore Dashboard/i }).length).toBeGreaterThan(0);
    expect(screen.getAllByRole("link", { name: /View on GitHub/i }).length).toBeGreaterThan(0);
  });

  it("discloses that RepoPilot is independent from GitHub", () => {
    renderWithProviders(<LandingPage />);
    expect(screen.getAllByText(/not affiliated with GitHub/i).length).toBeGreaterThan(0);
  });
});
