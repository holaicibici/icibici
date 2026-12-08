"use client";

import * as React from "react";
import Link from "next/link";
import {
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
} from "motion/react";
import { buttonVariants, type ButtonProps } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  EDITORIAL_EASE,
  MAGNETIC_SPRING,
  TACTILE_SPRING,
} from "@/components/motion/presets";

interface MagneticButtonBaseProps {
  label: string;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  variant?: ButtonProps["variant"];
  size?: ButtonProps["size"];
  className?: string;
  /** Max magnetic pull in pixels (default: 6) */
  magneticRange?: number;
  ariaLabel?: string;
}

interface MagneticAsLinkProps extends MagneticButtonBaseProps {
  href: string;
  type?: never;
  onClick?: never;
  disabled?: never;
}

interface MagneticAsButtonProps extends MagneticButtonBaseProps {
  href?: undefined;
  type?: "button" | "submit" | "reset";
  onClick?: React.MouseEventHandler<HTMLButtonElement>;
  disabled?: boolean;
}

export type MagneticButtonProps = MagneticAsLinkProps | MagneticAsButtonProps;

export function MagneticButton({
  label,
  leftIcon,
  rightIcon,
  variant = "primary",
  size = "lg",
  className,
  magneticRange = 6,
  ariaLabel,
  ...rest
}: MagneticButtonProps) {
  const prefersReduced = useReducedMotion();
  const wrapperRef = React.useRef<HTMLDivElement>(null);
  const [hovered, setHovered] = React.useState(false);

  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);
  const x = useSpring(rawX, MAGNETIC_SPRING);
  const y = useSpring(rawY, MAGNETIC_SPRING);

  function handleMouseMove(e: React.MouseEvent<HTMLDivElement>) {
    if (prefersReduced || !wrapperRef.current) return;
    const rect = wrapperRef.current.getBoundingClientRect();
    const relX = (e.clientX - rect.left) / rect.width - 0.5;
    const relY = (e.clientY - rect.top) / rect.height - 0.5;
    rawX.set(relX * magneticRange * 2);
    rawY.set(relY * magneticRange * 2);
  }

  function handleMouseLeave() {
    setHovered(false);
    rawX.set(0);
    rawY.set(0);
  }

  const innerContent = (
    <>
      {leftIcon && (
        <motion.span
          className="inline-flex shrink-0 items-center"
          animate={hovered && !prefersReduced ? { x: -1.5 } : { x: 0 }}
          transition={TACTILE_SPRING}
        >
          {leftIcon}
        </motion.span>
      )}
      <span className="relative inline-flex overflow-hidden leading-tight">
        <motion.span
          className="inline-block"
          animate={hovered && !prefersReduced ? { y: "-115%" } : { y: "0%" }}
          transition={{ duration: 0.34, ease: EDITORIAL_EASE }}
        >
          {label}
        </motion.span>
        <motion.span
          aria-hidden="true"
          className="absolute inset-0 inline-block"
          initial={{ y: "115%" }}
          animate={hovered && !prefersReduced ? { y: "0%" } : { y: "115%" }}
          transition={{ duration: 0.34, ease: EDITORIAL_EASE }}
        >
          {label}
        </motion.span>
      </span>
      {rightIcon && (
        <motion.span
          className="inline-flex shrink-0 items-center"
          animate={hovered && !prefersReduced ? { x: 3 } : { x: 0 }}
          transition={TACTILE_SPRING}
        >
          {rightIcon}
        </motion.span>
      )}
    </>
  );

  const sharedClasses = cn(
    buttonVariants({ variant, size }),
    "relative select-none",
    className
  );

  return (
    <motion.div
      ref={wrapperRef}
      style={prefersReduced ? undefined : { x, y }}
      onMouseMove={handleMouseMove}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={handleMouseLeave}
      whileTap={prefersReduced ? undefined : { scale: 0.97 }}
      transition={TACTILE_SPRING}
      className={cn(
        "inline-flex",
        className?.includes("w-full") && "w-full md:w-auto"
      )}
    >
      {"href" in rest && rest.href ? (
        <Link
          href={rest.href}
          aria-label={ariaLabel}
          className={sharedClasses}
        >
          {innerContent}
        </Link>
      ) : (
        <button
          type={rest.type ?? "button"}
          onClick={rest.onClick}
          disabled={rest.disabled}
          aria-label={ariaLabel}
          className={sharedClasses}
        >
          {innerContent}
        </button>
      )}
    </motion.div>
  );
}
