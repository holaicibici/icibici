"use client";

import * as React from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { AlertCircle, CheckCircle2, MailCheck, RefreshCw } from "lucide-react";
import { AuthShell } from "@/components/auth/AuthShell";
import { Button, buttonVariants } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";

function RevisaCorreoContent() {
  const searchParams = useSearchParams();
  const email = searchParams.get("email") ?? "";
  const nextPath = searchParams.get("next") ?? "/mi-cuenta";
  const [status, setStatus] = React.useState<
    "idle" | "sending" | "sent" | "error"
  >("idle");
  const [feedback, setFeedback] = React.useState<string>("");

  async function handleResend() {
    if (!email) return;
    setStatus("sending");
    setFeedback("");
    const supabase = createClient();
    const { error } = await supabase.auth.resend({
      type: "signup",
      email,
      options: {
        emailRedirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(nextPath)}`,
      },
    });
    if (error) {
      setStatus("error");
      setFeedback(
        "No pudimos reenviar el correo en este momento. Espera un minuto e inténtalo nuevamente."
      );
      return;
    }
    setStatus("sent");
    setFeedback("Enviamos un nuevo enlace de verificación a tu correo.");
  }

  return (
    <div className="space-y-5">
      <div className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-[#CAF0F8] text-[#023E8A]">
        <MailCheck className="h-6 w-6" aria-hidden="true" />
      </div>

      <div className="space-y-2">
        <h1 className="text-2xl font-extrabold tracking-tight text-[#023E8A] sm:text-3xl">
          Revisa tu correo
        </h1>
        <p className="text-sm leading-relaxed text-[#4A5872] sm:text-base">
          Te enviamos un enlace de confirmación{email ? " a " : "."}
          {email && <strong className="text-[#023E8A]">{email}</strong>}
          {email ? ". Ábrelo para verificar tu cuenta y continuar." : ""}
        </p>
      </div>

      {status === "sent" && (
        <div
          role="status"
          className="flex items-start gap-2.5 rounded-2xl border border-emerald-200 bg-emerald-50 p-3.5 text-xs text-emerald-900 sm:text-sm"
        >
          <CheckCircle2
            className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600"
            aria-hidden="true"
          />
          <span>{feedback}</span>
        </div>
      )}

      {status === "error" && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-2xl border border-rose-200 bg-rose-50 p-3.5 text-xs font-medium text-rose-900 sm:text-sm"
        >
          <AlertCircle
            className="mt-0.5 h-4 w-4 shrink-0 text-rose-600"
            aria-hidden="true"
          />
          <span>{feedback}</span>
        </div>
      )}

      <div className="space-y-3 pt-1">
        {email && (
          <Button
            type="button"
            variant="outline"
            size="lg"
            disabled={status === "sending"}
            onClick={handleResend}
            className="w-full"
          >
            <RefreshCw
              className={cn(
                "h-4 w-4",
                status === "sending" && "animate-spin"
              )}
              aria-hidden="true"
            />
            {status === "sending" ? "Reenviando..." : "Reenviar correo"}
          </Button>
        )}

        <Link
          href="/ingresar"
          className={cn(
            buttonVariants({ variant: "primary", size: "lg" }),
            "w-full"
          )}
        >
          Ir a ingresar
        </Link>
      </div>

      <div className="border-t border-[#E6EFF6] pt-5 text-center text-xs text-[#4A5872] sm:text-sm">
        ¿Te equivocaste de dirección?{" "}
        <Link
          href="/registro"
          className="font-bold text-[#0077B6] hover:text-[#023E8A]"
        >
          Cambiar correo
        </Link>
      </div>
    </div>
  );
}

export default function RevisaTuCorreoPage() {
  return (
    <AuthShell
      variant="centered"
      backHref="/registro"
      backLabel="Volver al registro"
    >
      <React.Suspense
        fallback={
          <div className="py-10 text-sm text-[#4A5872]">Cargando...</div>
        }
      >
        <RevisaCorreoContent />
      </React.Suspense>
    </AuthShell>
  );
}
