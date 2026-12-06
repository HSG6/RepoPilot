import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { RepositoriesPage } from "@/pages/repositories";
import { jsonResponse, renderWithProviders } from "./render";

describe("RepositoriesPage", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("validates repository URLs before making a write request", async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse({ items: [], total_accessible: 0 }));
    vi.stubGlobal("fetch", fetchMock);
    const user = userEvent.setup();
    renderWithProviders(<RepositoriesPage />);
    await waitFor(() => expect(screen.getByPlaceholderText("https://github.com/owner/repository")).toBeInTheDocument());
    await user.type(screen.getByPlaceholderText("https://github.com/owner/repository"), "not-a-url");
    await user.click(screen.getByRole("button", { name: "Add" }));
    expect((await screen.findAllByText("Enter a valid HTTPS GitHub repository URL.")).length).toBeGreaterThan(0);
    expect(fetchMock).not.toHaveBeenCalledWith(expect.stringContaining("/api/v1/repositories"), expect.objectContaining({ method: "POST" }));
  });

  it("shows an empty state without tracked repositories", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(jsonResponse({ items: [], total_accessible: 0 })));
    renderWithProviders(<RepositoriesPage />);
    expect(await screen.findByText("Add a repository to start building your overview.")).toBeInTheDocument();
  });
});
