"use client";

import * as React from "react";
import { RotateCw } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { EDITORIAL_EASE, VIEWPORT_ONCE } from "@/components/motion/presets";
import { cn } from "@/lib/utils";

interface BenefitFlipCardProps {
  frontIcon: React.ReactNode;
  backIcon: React.ReactNode;
  title: string;
  subtitle: string;
  description: string;
  delay?: number;
}

export function BenefitFlipCard({
  frontIcon,
  backIcon,
  title,
  subtitle,
  description,
  delay = 0,
}: BenefitFlipCardProps) {
  const prefersReduced = useReducedMotion();
  const [isHovered, setIsHovered] = React.useState(false);
  const [isTapped, setIsTapped] = React.useState(false);

  const isFlipped = isHovered || isTapped;

  return (
    <motion.article
      role="button"
      tabIndex={0}
      aria-pressed={isFlipped}
      aria-label={`${title} — ${subtitle}. ${description}`}
      onPointerEnter={(e) => {
        if (e.pointerType === "mouse") setIsHovered(true);
      }}
      onPointerLeave={(e) => {
        if (e.pointerType === "mouse") {
          setIsHovered(false);
          setIsTapped(false);
        }
      }}
      onClick={() => setIsTapped((prev) => !prev)}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          setIsTapped((prev) => !prev);
        }
      }}
      onBlur={() => setIsTapped(false)}
      initial={prefersReduced ? undefined : { opacity: 0, y: 18 }}
      whileInView={prefersReduced ? undefined : { opacity: 1, y: 0 }}
      viewport={VIEWPORT_ONCE}
      transition={{
        duration: 0.58,
        delay,
        ease: EDITORIAL_EASE,
      }}
      style={{ perspective: "1200px" }}
      className="group h-full cursor-pointer rounded-3xl outline-none focus-visible:ring-2 focus-visible:ring-[#48CAE4] focus-visible:ring-offset-2 focus-visible:ring-offset-[#023E8A]"
    >
      <motion.div
        className="grid h-full min-h-[272px] w-full"
        style={prefersReduced ? undefined : { transformStyle: "preserve-3d" }}
        animate={prefersReduced ? undefined : { rotateY: isFlipped ? 180 : 0 }}
        transition={{ duration: 0.65, ease: EDITORIAL_EASE }}
      >
        {/* Front face */}
        <div
          style={
            prefersReduced
              ? undefined
              : {
                  backfaceVisibility: "hidden",
                  WebkitBackfaceVisibility: "hidden",
                  transform: "rotateY(0deg)",
                }
          }
          className={cn(
            "col-start-1 row-start-1 flex h-full flex-col rounded-3xl border border-white/90 bg-white p-7 shadow-[0_14px_34px_rgba(3,11,26,0.22)] transition-shadow duration-300 group-hover:shadow-[0_18px_42px_rgba(3,11,26,0.3)]",
            isFlipped && "pointer-events-none",
            prefersReduced &&
              (isFlipped
                ? "opacity-0 transition-opacity duration-200"
                : "opacity-100 transition-opacity duration-200")
          )}
        >
          <span className="inline-flex shrink-0 text-[#023E8A]">
            {frontIcon}
          </span>

          <h3 className="mt-5 text-2xl font-extrabold leading-tight tracking-tight text-[#023E8A]">
            {title}
          </h3>

          <p className="mt-2.5 text-[15px] font-medium leading-relaxed text-[#4A5872] sm:text-base">
            {subtitle}
          </p>

          <div className="mt-auto flex items-center gap-1.5 pt-5 text-xs font-semibold text-[#0077B6]/80">
            <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Ver detalle</span>
          </div>
        </div>

        {/* Back face */}
        <div
          style={
            prefersReduced
              ? undefined
              : {
                  backfaceVisibility: "hidden",
                  WebkitBackfaceVisibility: "hidden",
                  transform: "rotateY(180deg)",
                }
          }
          className={cn(
            "col-start-1 row-start-1 flex h-full flex-col justify-between rounded-3xl border border-white/25 bg-[#2C4ACB] p-7 text-white shadow-[0_18px_42px_rgba(3,11,26,0.35)]",
            !isFlipped && "pointer-events-none",
            prefersReduced &&
              (isFlipped
                ? "opacity-100 transition-opacity duration-200"
                : "opacity-0 transition-opacity duration-200")
          )}
        >
          <div>
            <div className="flex items-center gap-3">
              <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/15 text-white">
                {backIcon}
              </span>
              <p className="font-[family-name:var(--font-display)] text-lg font-extrabold leading-tight text-white">
                {title}
              </p>
            </div>

            <p className="mt-4 text-sm leading-relaxed text-white/95 sm:text-[15px]">
              {description}
            </p>
          </div>
        </div>
      </motion.div>
    </motion.article>
  );
}
