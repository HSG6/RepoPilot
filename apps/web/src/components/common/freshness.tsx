import { Clock3 } from "lucide-react";
import { relativeTime } from "@/lib/utils";

export function DataFreshness({ timestamp, label = "Data freshness" }: { timestamp?: string | null; label?: string }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
      <Clock3 className="size-3.5" aria-hidden="true" />
      {label}: {timestamp ? relativeTime(timestamp) : "—"}
    </span>
  );
}
