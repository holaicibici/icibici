"use client";

import * as React from "react";
import { ChevronDown } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { EDITORIAL_EASE, TACTILE_SPRING } from "@/components/motion/presets";
import { cn } from "@/lib/utils";

export interface AccordionItemData {
  id: string;
  question: string;
  answer: string;
}

interface AccordionProps {
  items: AccordionItemData[];
  defaultOpenId?: string;
}

export function Accordion({ items, defaultOpenId }: AccordionProps) {
  const prefersReduced = useReducedMotion();
  const [openId, setOpenId] = React.useState<string | null>(
    defaultOpenId ?? items[0]?.id ?? null
  );

  return (
    <div className="divide-y divide-[#ADE8F4] rounded-2xl border border-[#ADE8F4] bg-white shadow-[0_6px_24px_rgba(3,4,94,0.04)]">
      {items.map((item) => {
        const isOpen = openId === item.id;
        return (
          <div key={item.id} className="px-5 sm:px-7">
            <button
              type="button"
              aria-expanded={isOpen}
              aria-controls={`faq-panel-${item.id}`}
              id={`faq-trigger-${item.id}`}
              onClick={() => setOpenId(isOpen ? null : item.id)}
              className="flex w-full items-center justify-between gap-4 py-5 text-left text-base font-semibold text-[#023E8A] transition-colors hover:text-[#0077B6] sm:text-lg cursor-pointer"
            >
              <span>{item.question}</span>
              <span
                className={cn(
                  "flex h-8 w-8 shrink-0 items-center justify-center rounded-full border transition-colors duration-200",
                  isOpen
                    ? "border-[#023E8A] bg-[#023E8A] text-white"
                    : "border-[#ADE8F4] bg-[#CAF0F8]/50 text-[#023E8A]"
                )}
              >
                <motion.span
                  animate={{ rotate: isOpen ? 180 : 0 }}
                  transition={prefersReduced ? { duration: 0 } : TACTILE_SPRING}
                  className="inline-flex"
                >
                  <ChevronDown className="h-4 w-4" aria-hidden="true" />
                </motion.span>
              </span>
            </button>
            <AnimatePresence initial={false}>
              {isOpen && (
                <motion.div
                  id={`faq-panel-${item.id}`}
                  role="region"
                  aria-labelledby={`faq-trigger-${item.id}`}
                  initial={
                    prefersReduced ? { opacity: 1 } : { opacity: 0, y: -8 }
                  }
                  animate={{ opacity: 1, y: 0 }}
                  exit={
                    prefersReduced ? { opacity: 0 } : { opacity: 0, y: -6 }
                  }
                  transition={{
                    duration: prefersReduced ? 0 : 0.26,
                    ease: EDITORIAL_EASE,
                  }}
                  className="pb-5"
                >
                  <p className="text-sm leading-relaxed text-[#4A5872] sm:text-base">
                    {item.answer}
                  </p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        );
      })}
    </div>
  );
}
