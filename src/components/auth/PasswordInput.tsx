"use client";

import * as React from "react";
import { Eye, EyeOff, Lock } from "lucide-react";
import { cn } from "@/lib/utils";

export interface PasswordInputProps {
  id: string;
  name?: string;
  value?: string;
  defaultValue?: string;
  onChange?: React.ChangeEventHandler<HTMLInputElement>;
  onBlur?: React.FocusEventHandler<HTMLInputElement>;
  placeholder?: string;
  autoComplete?: string;
  required?: boolean;
  minLength?: number;
  hasError?: boolean;
  ariaDescribedBy?: string;
  className?: string;
}

/** Password field with accessible show/hide toggle and password-manager support. */
export function PasswordInput({
  id,
  name,
  value,
  defaultValue,
  onChange,
  onBlur,
  placeholder = "••••••••",
  autoComplete,
  required,
  minLength,
  hasError = false,
  ariaDescribedBy,
  className,
}: PasswordInputProps) {
  const [visible, setVisible] = React.useState(false);

  return (
    <div className="relative">
      <Lock
        className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#4A5872]"
        aria-hidden="true"
      />
      <input
        id={id}
        name={name}
        type={visible ? "text" : "password"}
        value={value}
        defaultValue={defaultValue}
        onChange={onChange}
        onBlur={onBlur}
        placeholder={placeholder}
        autoComplete={autoComplete}
        required={required}
        minLength={minLength}
        aria-invalid={hasError || undefined}
        aria-describedby={ariaDescribedBy}
        className={cn(
          "h-12 w-full rounded-xl border bg-[#F7FBFE] pl-10 pr-12 font-sans text-base text-[#0B132B] placeholder:text-[#4A5872]/70 transition-colors focus:bg-white focus:outline-none focus:ring-4 sm:text-sm",
          hasError
            ? "border-rose-400 bg-rose-50/40 focus:border-rose-500 focus:ring-rose-200/60"
            : "border-[#ADE8F4] focus:border-[#0077B6] focus:ring-[#00B4D8]/20",
          className
        )}
      />
      <button
        type="button"
        onClick={() => setVisible((prev) => !prev)}
        aria-label={visible ? "Ocultar contraseña" : "Mostrar contraseña"}
        aria-pressed={visible}
        className="absolute right-1.5 top-1/2 inline-flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-[#4A5872] transition-colors hover:bg-[#CAF0F8]/60 hover:text-[#023E8A] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#0077B6] cursor-pointer"
      >
        {visible ? (
          <EyeOff className="h-4 w-4" aria-hidden="true" />
        ) : (
          <Eye className="h-4 w-4" aria-hidden="true" />
        )}
      </button>
    </div>
  );
}
