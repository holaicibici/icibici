"use client";

import * as React from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import { buttonVariants, type ButtonProps } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { EDITORIAL_EASE, TACTILE_SPRING } from "@/components/motion/presets";

interface MagneticButtonBaseProps {
  label: string;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  variant?: ButtonProps["variant"];
  size?: ButtonProps["size"];
  className?: string;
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
  ariaLabel,
  ...rest
}: MagneticButtonProps) {
  const prefersReduced = useReducedMotion();
  const [hovered, setHovered] = React.useState(false);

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
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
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
