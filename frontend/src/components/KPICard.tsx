import type { ReactNode } from "react";
import { formatCompactCurrency, formatCompactNumber } from "../lib/format";

interface KPICardProps {
  label: string;
  /** null means the value is unknown and is shown as a dash, never as zero. */
  value: number | null;
  icon: ReactNode;
  format?: "currency" | "number";
  loading?: boolean;
  /** Ties the card's accent to a chart series color (blue = slot 1, teal = slot 3) so KPI accents and chart hues read as one system. */
  tone?: "blue" | "teal";
}

const TONE_CLASSES: Record<NonNullable<KPICardProps["tone"]>, { bar: string; badge: string; icon: string }> = {
  blue: { bar: "bg-accent", badge: "bg-accent-soft", icon: "text-accent" },
  teal: { bar: "bg-teal", badge: "bg-teal-soft", icon: "text-teal" },
};

export function KPICard({ label, value, icon, format = "number", loading, tone = "blue" }: KPICardProps) {
  const formatValue = format === "currency" ? formatCompactCurrency : formatCompactNumber;
  const toneClasses = TONE_CLASSES[tone];

  return (
    <div className="group relative overflow-hidden rounded-xl border border-line bg-surface p-4 shadow-sm lg:p-5 transition-shadow hover:shadow-md">
      <span className={`absolute inset-x-0 top-0 h-1 ${toneClasses.bar}`} aria-hidden="true" />

      {/* Text scales with the card so amounts fit even in a 320px viewport. Wide cards have room for
          the value beside the icon; on narrow ones the label's min height pushes it below. */}
      <div className="@container relative">
        <p className="text-xs font-semibold uppercase tracking-wide text-ink-muted @[8rem]:min-h-10 @[8rem]:pr-[3.25rem] @[11rem]:min-h-0">
          {label}
        </p>
        {/* Decorative: dropped on the narrowest cards, where it would cover the label. */}
        <div
          className={`absolute top-0 right-0 hidden h-10 w-10 items-center justify-center rounded-lg @[8rem]:flex ${toneClasses.badge}`}
        >
          <span className={`h-5 w-5 ${toneClasses.icon}`}>{icon}</span>
        </div>

        {loading && value === null ? (
          <div className="mt-2.5 h-8 w-24 animate-pulse rounded bg-line" aria-hidden="true" />
        ) : (
          // Refetch fades the old value, same as the charts.
          <p
            className={`mt-1.5 text-[clamp(1.125rem,18cqi,1.875rem)] leading-[1.2] font-bold tracking-tight whitespace-nowrap text-ink transition-opacity ${loading ? "opacity-50" : "opacity-100"}`}
          >
            {value === null ? (
              <>
                <span aria-hidden="true">—</span>
                <span className="sr-only">Not available</span>
              </>
            ) : (
              formatValue(value)
            )}
          </p>
        )}
      </div>
    </div>
  );
}
