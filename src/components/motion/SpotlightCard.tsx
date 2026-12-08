"use client";

import * as React from "react";
import Image from "next/image";
import {
  motion,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
} from "motion/react";
import { cn } from "@/lib/utils";
import { EDITORIAL_EASE, VIEWPORT_ONCE } from "@/components/motion/presets";

interface SpotlightCardProps {
  children: React.ReactNode;
  className?: string;
  spotlightColor?: string;
  spotlightSize?: number;
  reveal?: boolean;
  delay?: number;
}

export function SpotlightCard({
  children,
  className,
  spotlightColor = "rgba(0, 119, 182, 0.42)",
  spotlightSize = 260,
  reveal = true,
  delay = 0,
}: SpotlightCardProps) {
  const prefersReduced = useReducedMotion();
  const mouseX = useMotionValue(-999);
  const mouseY = useMotionValue(-999);
  const [isHovered, setIsHovered] = React.useState(false);

  const borderSpotlight = useMotionTemplate`radial-gradient(${spotlightSize}px circle at ${mouseX}px ${mouseY}px, ${spotlightColor}, transparent 70%)`;

  function handleMouseMove(e: React.MouseEvent<HTMLElement>) {
    if (prefersReduced) return;
    const rect = e.currentTarget.getBoundingClientRect();
    mouseX.set(e.clientX - rect.left);
    mouseY.set(e.clientY - rect.top);
  }

  return (
    <motion.article
      onMouseMove={handleMouseMove}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      initial={
        reveal && !prefersReduced ? { opacity: 0, y: 18 } : undefined
      }
      whileInView={
        reveal && !prefersReduced ? { opacity: 1, y: 0 } : undefined
      }
      viewport={reveal ? VIEWPORT_ONCE : undefined}
      transition={{
        duration: 0.58,
        delay,
        ease: EDITORIAL_EASE,
      }}
      className={cn("relative", className)}
    >
      {!prefersReduced && (
        <motion.div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-20 rounded-[inherit] p-[1px]"
          style={{
            background: borderSpotlight,
            opacity: isHovered ? 1 : 0,
            transition: "opacity 220ms ease",
            WebkitMask:
              "linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)",
            WebkitMaskComposite: "xor",
            maskComposite: "exclude",
          }}
        />
      )}
      {children}
    </motion.article>
  );
}

interface PhotoRevealCardProps {
  imageSrc: string;
  imageAlt: string;
  sizes: string;
  scrimClassName: string;
  children: React.ReactNode;
  className?: string;
  spotlightColor?: string;
  spotlightSize?: number;
  hoverScale?: number;
  delay?: number;
}

export function PhotoRevealCard({
  imageSrc,
  imageAlt,
  sizes,
  scrimClassName,
  children,
  className,
  spotlightColor = "rgba(144, 224, 239, 0.55)",
  spotlightSize = 260,
  hoverScale = 1.03,
  delay = 0,
}: PhotoRevealCardProps) {
  const prefersReduced = useReducedMotion();
  const mouseX = useMotionValue(-999);
  const mouseY = useMotionValue(-999);
  const [hovered, setHovered] = React.useState(false);

  const borderSpotlight = useMotionTemplate`radial-gradient(${spotlightSize}px circle at ${mouseX}px ${mouseY}px, ${spotlightColor}, transparent 70%)`;

  function handleMouseMove(e: React.MouseEvent<HTMLElement>) {
    if (prefersReduced) return;
    const rect = e.currentTarget.getBoundingClientRect();
    mouseX.set(e.clientX - rect.left);
    mouseY.set(e.clientY - rect.top);
  }

  return (
    <motion.article
      onMouseMove={handleMouseMove}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      initial={
        prefersReduced
          ? { opacity: 1 }
          : {
              clipPath: "inset(12% 0% 12% 0% round 24px)",
              opacity: 0.75,
            }
      }
      whileInView={
        prefersReduced
          ? { opacity: 1 }
          : {
              clipPath: "inset(0% 0% 0% 0% round 24px)",
              opacity: 1,
            }
      }
      viewport={VIEWPORT_ONCE}
      transition={{
        duration: prefersReduced ? 0 : 0.65,
        delay: prefersReduced ? 0 : delay,
        ease: EDITORIAL_EASE,
      }}
      className={cn("relative overflow-hidden", className)}
    >
      <motion.div
        className="absolute inset-0"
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
        <Image
          src={imageSrc}
          alt={imageAlt}
          fill
          sizes={sizes}
          className="object-cover"
        />
      </motion.div>

      <div aria-hidden="true" className={scrimClassName} />

      {!prefersReduced && (
        <motion.div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-20 rounded-[inherit] p-[1px]"
          style={{
            background: borderSpotlight,
            opacity: hovered ? 1 : 0,
            transition: "opacity 220ms ease",
            WebkitMask:
              "linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)",
            WebkitMaskComposite: "xor",
            maskComposite: "exclude",
          }}
        />
      )}

      {children}
    </motion.article>
  );
}
