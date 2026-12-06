import type { LucideIcon } from "lucide-react";
import { motion } from "framer-motion";
import { Card } from "@/components/ui/card";
import { formatNumber } from "@/lib/utils";

export function StatCard({
  label,
  value,
  icon: Icon,
  hint,
  delay = 0,
}: {
  label: string;
  value: number | string;
  icon?: LucideIcon;
  hint?: string;
  delay?: number;
}) {
  const display = typeof value === "number" ? formatNumber(value) : value;
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28, delay }}
    >
      <Card className="surface-hover h-full p-5">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-sm font-medium text-muted-foreground">{label}</p>
            <p className="mt-2 text-2xl font-bold tracking-[-0.03em]">{display}</p>
          </div>
          {Icon && (
            <span className="grid size-10 place-items-center rounded-xl bg-primary/10 text-primary">
              <Icon className="size-5" aria-hidden="true" />
            </span>
          )}
        </div>
        {hint && <p className="mt-3 text-xs leading-5 text-muted-foreground">{hint}</p>}
      </Card>
    </motion.div>
  );
}
