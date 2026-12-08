"use client";

import * as React from "react";
import { motion, useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils";
import { EDITORIAL_EASE, VIEWPORT_ONCE } from "@/components/motion/presets";

interface CurtainMediaProps {
  children: React.ReactNode;
  className?: string;
  /** Border radius inside clipPath inset (default: 12px) */
  radius?: string;
  /** Subtle optical zoom on hover (default: 1.03) */
  hoverScale?: number;
  delay?: number;
}

export function CurtainMedia({
  children,
  className,
  radius = "12px",
  hoverScale = 1.03,
  delay = 0,
}: CurtainMediaProps) {
  const prefersReduced = useReducedMotion();
  const [hovered, setHovered] = React.useState(false);

  return (
    <motion.div
      className={cn("relative overflow-hidden", className)}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      initial={
        prefersReduced
          ? { opacity: 1 }
          : {
              clipPath: `inset(12% 0% 12% 0% round ${radius})`,
              opacity: 0.8,
            }
      }
      whileInView={
        prefersReduced
          ? { opacity: 1 }
          : {
              clipPath: `inset(0% 0% 0% 0% round ${radius})`,
              opacity: 1,
            }
      }
      viewport={VIEWPORT_ONCE}
      transition={{
        duration: prefersReduced ? 0 : 0.65,
        delay: prefersReduced ? 0 : delay,
        ease: EDITORIAL_EASE,
      }}
    >
      <motion.div
        className="relative h-full w-full"
        initial={prefersReduced ? { scale: 1 } : { scale: 1.08 }}
        whileInView={{ scale: hovered && !prefersReduced ? hoverScale : 1 }}
        animate={{ scale: hovered && !prefersReduced ? hoverScale : 1 }}
        viewport={VIEWPORT_ONCE}
        transition={{
          duration: prefersReduced ? 0 : 0.6,
          delay: hovered ? 0 : prefersReduced ? 0 : delay,
          ease: EDITORIAL_EASE,
        }}
      >
        {children}
      </motion.div>
    </motion.div>
  );
}
