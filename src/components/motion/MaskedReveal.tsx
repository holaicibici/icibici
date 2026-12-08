"use client";

import * as React from "react";
import { motion, useReducedMotion } from "motion/react";
import { EDITORIAL_EASE, VIEWPORT_ONCE } from "@/components/motion/presets";

interface MaskedLinesProps {
  lines: string[];
  as?: "h1" | "h2" | "h3";
  className?: string;
  /** True for scroll-triggered below-the-fold headings; false for above-the-fold Hero */
  inView?: boolean;
  stagger?: number;
  delay?: number;
}

export function MaskedLines({
  lines,
  as = "h2",
  className,
  inView = false,
  stagger = 0.08,
  delay = 0,
}: MaskedLinesProps) {
  const prefersReduced = useReducedMotion();
  const Tag = motion[as];

  const containerVariants = {
    hidden: {},
    visible: {
      transition: {
        staggerChildren: prefersReduced ? 0 : stagger,
        delayChildren: prefersReduced ? 0 : delay,
      },
    },
  };

  const lineVariants = {
    hidden: prefersReduced ? { opacity: 1, y: "0%" } : { opacity: 0, y: "105%" },
    visible: {
      opacity: 1,
      y: "0%",
      transition: {
        duration: prefersReduced ? 0 : 0.62,
        ease: EDITORIAL_EASE,
      },
    },
  };

  return (
    <Tag
      className={className}
      variants={containerVariants}
      initial="hidden"
      {...(inView
        ? { whileInView: "visible", viewport: VIEWPORT_ONCE }
        : { animate: "visible" })}
    >
      {lines.map((line, index) => (
        <span
          key={index}
          className="block overflow-hidden pb-[0.06em] -mb-[0.06em]"
        >
          <motion.span className="block" variants={lineVariants}>
            {line}
          </motion.span>
        </span>
      ))}
    </Tag>
  );
}

interface EditorialFadeProps {
  children: React.ReactNode;
  className?: string;
  delay?: number;
  yOffset?: number;
  inView?: boolean;
}

export function EditorialFade({
  children,
  className,
  delay = 0,
  yOffset = 16,
  inView = true,
}: EditorialFadeProps) {
  const prefersReduced = useReducedMotion();

  return (
    <motion.div
      className={className}
      initial={
        prefersReduced ? { opacity: 1, y: 0 } : { opacity: 0, y: yOffset }
      }
      {...(inView
        ? { whileInView: { opacity: 1, y: 0 }, viewport: VIEWPORT_ONCE }
        : { animate: { opacity: 1, y: 0 } })}
      transition={{
        duration: prefersReduced ? 0 : 0.56,
        delay: prefersReduced ? 0 : delay,
        ease: EDITORIAL_EASE,
      }}
    >
      {children}
    </motion.div>
  );
}

export function StaggerGroup({
  children,
  className,
  stagger = 0.07,
}: {
  children: React.ReactNode;
  className?: string;
  stagger?: number;
}) {
  const prefersReduced = useReducedMotion();

  return (
    <motion.div
      className={className}
      initial="hidden"
      whileInView="visible"
      viewport={VIEWPORT_ONCE}
      variants={{
        hidden: {},
        visible: {
          transition: {
            staggerChildren: prefersReduced ? 0 : stagger,
          },
        },
      }}
    >
      {children}
    </motion.div>
  );
}

export function StaggerItem({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  const prefersReduced = useReducedMotion();

  return (
    <motion.div
      className={className}
      variants={{
        hidden: prefersReduced ? { opacity: 1, y: 0 } : { opacity: 0, y: 18 },
        visible: {
          opacity: 1,
          y: 0,
          transition: {
            duration: prefersReduced ? 0 : 0.56,
            ease: EDITORIAL_EASE,
          },
        },
      }}
    >
      {children}
    </motion.div>
  );
}
