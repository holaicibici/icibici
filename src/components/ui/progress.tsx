"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

export type ProgressTone = "ok" | "warning" | "danger" | "brand";

const INDICATOR_CLASSES: Record<ProgressTone, string> = {
  ok: "bg-emerald-500",
  warning: "bg-amber-500",
  danger: "bg-rose-600",
  brand: "bg-[#0077B6]",
};

const TRACK_CLASSES: Record<ProgressTone, string> = {
  ok: "bg-emerald-100/90",
  warning: "bg-amber-100/90",
  danger: "bg-rose-100/90",
  brand: "bg-[#EAF7FC]",
};

interface ProgressProps extends React.HTMLAttributes<HTMLDivElement> {
  value: number;
  max?: number;
  tone?: ProgressTone;
  size?: "sm" | "md";
}

/** Accessible linear progress indicator with semantic wear-health tones. */
export function Progress({
  value,
  max = 100,
  tone = "brand",
  size = "md",
  className,
  ...props
}: ProgressProps) {
  const safeMax = max > 0 ? max : 100;
  const clamped = Math.min(safeMax, Math.max(0, value));
  const pct = Math.round((clamped / safeMax) * 100);

  return (
    <div
      role="progressbar"
      aria-valuenow={pct}
      aria-valuemin={0}
      aria-valuemax={100}
      className={cn(
        "relative w-full overflow-hidden rounded-full",
        size === "sm" ? "h-2" : "h-2.5",
        TRACK_CLASSES[tone],
        className
      )}
      {...props}
    >
      <div
        className={cn(
          "h-full rounded-full transition-[width] duration-300 ease-out motion-reduce:transition-none",
          INDICATOR_CLASSES[tone]
        )}
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}

interface SegmentedHealthBarProps {
  okCount: number;
  warningCount: number;
  dangerCount: number;
  className?: string;
}

/** Proportional 3-state health bar summarizing component wear at a glance. */
export function SegmentedHealthBar({
  okCount,
  warningCount,
  dangerCount,
  className,
}: SegmentedHealthBarProps) {
  const total = Math.max(0, okCount + warningCount + dangerCount);
  const okPct = total > 0 ? (okCount / total) * 100 : 100;
  const warnPct = total > 0 ? (warningCount / total) * 100 : 0;
  const dangerPct = total > 0 ? (dangerCount / total) * 100 : 0;

  return (
    <div
      role="img"
      aria-label={`Estado de componentes: ${dangerCount} por cambiar, ${warningCount} por revisar, ${okCount} en buen estado`}
      className={cn(
        "flex h-2 w-full overflow-hidden rounded-full bg-[#E6EFF6]",
        className
      )}
    >
      {dangerCount > 0 && (
        <span
          className="h-full bg-rose-600 transition-[width] duration-300 motion-reduce:transition-none"
          style={{ width: `${dangerPct}%` }}
        />
      )}
      {warningCount > 0 && (
        <span
          className="h-full bg-amber-500 transition-[width] duration-300 motion-reduce:transition-none"
          style={{ width: `${warnPct}%` }}
        />
      )}
      {okCount > 0 && (
        <span
          className="h-full bg-emerald-500 transition-[width] duration-300 motion-reduce:transition-none"
          style={{ width: `${okPct}%` }}
        />
      )}
    </div>
  );
}
