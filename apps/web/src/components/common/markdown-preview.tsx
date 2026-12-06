import { Fragment, type ReactNode } from "react";

function inline(text: string): ReactNode[] {
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g).filter(Boolean);
  return parts.map((part, index) => {
    if (part.startsWith("**") && part.endsWith("**")) return <strong key={index}>{part.slice(2, -2)}</strong>;
    if (part.startsWith("`") && part.endsWith("`")) return <code key={index} className="rounded bg-muted px-1.5 py-0.5 text-xs">{part.slice(1, -1)}</code>;
    return <Fragment key={index}>{part}</Fragment>;
  });
}

export function MarkdownPreview({ content }: { content: string }) {
  const lines = content.split("\n");
  return (
    <div className="space-y-3 text-sm leading-7">
      {lines.map((line, index) => {
        if (!line.trim()) return <div key={index} className="h-1" />;
        if (line.startsWith("# ")) return <h1 key={index} className="text-2xl font-bold">{inline(line.slice(2))}</h1>;
        if (line.startsWith("## ")) return <h2 key={index} className="text-xl font-semibold">{inline(line.slice(3))}</h2>;
        if (line.startsWith("### ")) return <h3 key={index} className="text-lg font-semibold">{inline(line.slice(4))}</h3>;
        if (line.startsWith("- ")) return <li key={index} className="ms-5 list-disc">{inline(line.slice(2))}</li>;
        if (/^\d+\. /.test(line)) return <li key={index} className="ms-5 list-decimal">{inline(line.replace(/^\d+\. /, ""))}</li>;
        return <p key={index}>{inline(line)}</p>;
      })}
    </div>
  );
}
