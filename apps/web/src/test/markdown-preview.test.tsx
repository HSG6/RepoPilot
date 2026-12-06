import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { MarkdownPreview } from "@/components/common/markdown-preview";

describe("MarkdownPreview", () => {
  it("renders headings, emphasis, and code without injecting HTML", () => {
    const { container } = render(
      <MarkdownPreview content={"# Title\n\n**Important** and `code`\n\n<script>alert('xss')</script>"} />,
    );
    expect(screen.getByRole("heading", { name: "Title" })).toBeInTheDocument();
    expect(screen.getByText("Important")).toBeInTheDocument();
    expect(container.querySelector("script")).toBeNull();
    expect(screen.getByText(/<script>/)).toBeInTheDocument();
  });
});
