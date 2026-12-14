"use client";

import * as React from "react";
import { Phone } from "lucide-react";
import {
  formatChileanMobileDisplay,
  sanitizeChileanMobileDigits,
} from "@/lib/auth/validation";
import { cn } from "@/lib/utils";

export interface ChilePhoneInputProps {
  id: string;
  name?: string;
  digits: string;
  onDigitsChange: (digits: string) => void;
  onBlur?: React.FocusEventHandler<HTMLInputElement>;
  hasError?: boolean;
  ariaDescribedBy?: string;
  className?: string;
}

/** Chilean mobile phone field with fixed "+56" prefix and paste/country-code cleanup. */
export function ChilePhoneInput({
  id,
  name,
  digits,
  onDigitsChange,
  onBlur,
  hasError = false,
  ariaDescribedBy,
  className,
}: ChilePhoneInputProps) {
  const displayValue = formatChileanMobileDisplay(digits);
  const fullStoredValue = digits ? `+56 ${displayValue}` : "";

  return (
    <div className={className}>
      {name && <input type="hidden" name={name} value={fullStoredValue} />}
      <div
        className={cn(
          "flex h-12 w-full overflow-hidden rounded-xl border bg-[#F7FBFE] transition-colors focus-within:bg-white focus-within:ring-4",
          hasError
            ? "border-rose-400 bg-rose-50/40 focus-within:border-rose-500 focus-within:ring-rose-200/60"
            : "border-[#ADE8F4] focus-within:border-[#0077B6] focus-within:ring-[#00B4D8]/20"
        )}
      >
        <span
          className="flex shrink-0 select-none items-center gap-1.5 border-r border-[#ADE8F4]/80 bg-[#EAF6FB] px-3 text-sm font-bold text-[#023E8A]"
          aria-hidden="true"
        >
          <Phone className="h-4 w-4 text-[#0077B6]" />
          <span>+56</span>
        </span>
        <input
          id={id}
          type="tel"
          inputMode="numeric"
          autoComplete="tel-national"
          value={displayValue}
          onChange={(e) => {
            onDigitsChange(sanitizeChileanMobileDigits(e.target.value));
          }}
          onBlur={onBlur}
          placeholder="9 1234 5678"
          aria-invalid={hasError || undefined}
          aria-describedby={ariaDescribedBy}
          className="h-full w-full min-w-0 bg-transparent px-3.5 font-sans text-base text-[#0B132B] placeholder:text-[#4A5872]/70 focus:outline-none sm:text-sm"
        />
      </div>
    </div>
  );
}
