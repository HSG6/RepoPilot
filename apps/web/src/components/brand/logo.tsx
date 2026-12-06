import { cn } from "@/lib/utils";

export function RepoPilotLogo({ className, compact = false }: { className?: string; compact?: boolean }) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <svg aria-hidden="true" viewBox="0 0 40 40" className="size-9 shrink-0" fill="none">
        <rect width="40" height="40" rx="11" fill="#256B50" />
        <path d="M11 12.5h8.2c4.7 0 7.8 2.4 7.8 6.2 0 2.3-1.1 4.1-3 5.2l4.1 4.6h-5.2l-3.5-4.1h-3.6V28H11V12.5Z" fill="white" />
        <path d="M16 16.4v4.2h3.3c1.8 0 2.8-.8 2.8-2.1 0-1.4-1-2.1-2.8-2.1H16Z" fill="#9ED4BD" />
        <path d="M7 31.5h26" stroke="#9ED4BD" strokeWidth="2" strokeLinecap="round" />
      </svg>
      {!compact && <span className="text-lg font-bold tracking-[-0.03em] text-foreground">RepoPilot</span>}
    </span>
  );
}
