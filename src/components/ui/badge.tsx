import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold tracking-tight",
  {
    variants: {
      variant: {
        ice: "bg-[#CAF0F8] text-[#023E8A] border border-[#ADE8F4]",
        navy: "bg-[#03045E] text-white",
        cyan: "bg-[#00B4D8]/20 text-[#90E0EF] border border-[#00B4D8]/40",
        outline: "bg-white text-[#023E8A] border border-[#ADE8F4]",
        success: "bg-emerald-50 text-emerald-800 border border-emerald-200",
        warning: "bg-amber-50 text-amber-800 border border-amber-200",
        danger: "bg-rose-50 text-rose-800 border border-rose-200",
      },
    },
    defaultVariants: {
      variant: "ice",
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant, className }))} {...props} />;
}
