"use client";

import * as React from "react";
import {
  motion,
  useReducedMotion,
  useScroll,
  useTransform,
} from "motion/react";
import { cn } from "@/lib/utils";

interface ParallaxMediaProps {
  children: React.ReactNode;
  className?: string;
  /** "hero" starts tracking at top of viewport; "section" tracks full scroll pass */
  mode?: "hero" | "section";
  /** Range in % (default: ["-4%", "4%"]) */
  range?: [string, string];
}

export function ParallaxMedia({
  children,
  className,
  mode = "section",
  range = ["-4%", "4%"],
}: ParallaxMediaProps) {
  const prefersReduced = useReducedMotion();
  const containerRef = React.useRef<HTMLDivElement>(null);

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset:
      mode === "hero" ? ["start start", "end start"] : ["start end", "end start"],
  });

  const y = useTransform(
    scrollYProgress,
    [0, 1],
    mode === "hero" ? ["0%", range[1]] : range
  );

  return (
    <div
      ref={containerRef}
      className={cn("relative overflow-hidden", className)}
    >
      <motion.div
        className="relative h-full w-full will-change-transform"
        style={
          prefersReduced
            ? undefined
            : {
                y,
                scale: 1.09,
              }
        }
      >
        {children}
      </motion.div>
    </div>
  );
}
