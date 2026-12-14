"use client";

import * as React from "react";
import Link from "next/link";
import { AlertCircle, CheckCircle2, Loader2, Mail } from "lucide-react";
import { AuthShell } from "@/components/auth/AuthShell";
import { Button, buttonVariants } from "@/components/ui/button";
import { isValidEmail } from "@/lib/auth/validation";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";

export default function RecuperarClavePage() {
  const [email, setEmail] = React.useState("");
  const [status, setStatus] = React.useState<
    "idle" | "sending" | "sent" | "error"
  >("idle");
  const [errorMessage, setErrorMessage] = React.useState("");
  const [fieldError, setFieldError] = React.useState<string | undefined>(
    undefined
  );

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = email.trim().toLowerCase();
    if (!trimmed) {
      setFieldError("Ingresa el correo con el que te registraste.");
      setStatus("error");
      setErrorMessage("Ingresa el correo con el que te registraste.");
      return;
    }
    if (!isValidEmail(trimmed)) {
      const msg =
        "Ingresa un correo electrónico válido (ej. nombre@correo.cl).";
      setFieldError(msg);
      setStatus("error");
      setErrorMessage(msg);
      return;
    }

    setFieldError(undefined);
    setStatus("sending");
    setErrorMessage("");

    const supabase = createClient();
    const { error } = await supabase.auth.resetPasswordForEmail(trimmed, {
      redirectTo: `${window.location.origin}/auth/callback?next=/recuperar-clave/nueva`,
    });

    if (error) {
      setStatus("error");
      setErrorMessage(
        "No pudimos enviar el enlace en este momento. Inténtalo nuevamente en unos minutos."
      );
      return;
    }

    setStatus("sent");
  }

  return (
    <AuthShell
      variant="centered"
      backHref="/ingresar"
      backLabel="Volver a ingresar"
    >
      <div className="space-y-2">
        <h1 className="text-2xl font-extrabold tracking-tight text-[#023E8A] sm:text-3xl">
          Recuperar contraseña
        </h1>
        <p className="text-sm leading-relaxed text-[#4A5872] sm:text-base">
          Ingresa el correo con el que te registraste y te enviaremos un enlace
          para definir una contraseña nueva.
        </p>
      </div>

      {status === "sent" ? (
        <div className="mt-6 space-y-5">
          <div className="flex items-start gap-2.5 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900">
            <CheckCircle2
              className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600"
              aria-hidden="true"
            />
            <div>
              <p className="font-bold">Revisa tu correo</p>
              <p className="mt-1 text-xs leading-relaxed sm:text-sm">
                Si existe una cuenta asociada a <strong>{email}</strong>,
                recibirás un enlace para crear una contraseña nueva.
              </p>
            </div>
          </div>
          <Link
            href="/ingresar"
            className={cn(
              buttonVariants({ variant: "primary", size: "lg" }),
              "w-full"
            )}
          >
            Volver a ingresar
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-5">
          {status === "error" && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-2xl border border-rose-200 bg-rose-50 p-3.5 text-xs font-medium text-rose-900 sm:text-sm"
            >
              <AlertCircle
                className="mt-0.5 h-4 w-4 shrink-0 text-rose-600"
                aria-hidden="true"
              />
              <span>{errorMessage}</span>
            </div>
          )}

          <div className="space-y-1.5">
            <label
              htmlFor="recover-email"
              className="text-xs font-bold uppercase tracking-wide text-[#023E8A]"
            >
              Correo electrónico
            </label>
            <div className="relative">
              <Mail
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#4A5872]"
                aria-hidden="true"
              />
              <input
                id="recover-email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => {
                  const nextEmail = e.target.value;
                  setEmail(nextEmail);
                  if (
                    fieldError &&
                    (nextEmail.trim() === "" || isValidEmail(nextEmail))
                  ) {
                    setFieldError(undefined);
                  }
                  if (status === "error") {
                    setStatus("idle");
                    setErrorMessage("");
                  }
                }}
                onBlur={() => {
                  const trimmed = email.trim();
                  if (trimmed && !isValidEmail(trimmed)) {
                    setFieldError(
                      "Ingresa un correo electrónico válido (ej. nombre@correo.cl)."
                    );
                  }
                }}
                aria-invalid={Boolean(fieldError) || undefined}
                aria-describedby={fieldError ? "recover-email-error" : undefined}
                placeholder="camila@correo.cl"
                className={cn(
                  "h-12 w-full rounded-xl border bg-[#F7FBFE] pl-10 pr-3.5 font-sans text-base text-[#0B132B] placeholder:text-[#4A5872]/70 transition-colors focus:bg-white focus:outline-none focus:ring-4 sm:text-sm",
                  fieldError
                    ? "border-rose-400 bg-rose-50/40 focus:border-rose-500 focus:ring-rose-200/60"
                    : "border-[#ADE8F4] focus:border-[#0077B6] focus:ring-[#00B4D8]/20"
                )}
              />
            </div>
            {fieldError && (
              <p
                id="recover-email-error"
                className="text-xs font-medium text-rose-700"
              >
                {fieldError}
              </p>
            )}
          </div>

          <Button
            type="submit"
            size="lg"
            disabled={status === "sending"}
            className="w-full"
          >
            {status === "sending" ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                Enviando enlace...
              </>
            ) : (
              "Enviar enlace"
            )}
          </Button>
        </form>
      )}
    </AuthShell>
  );
}
