"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, Check, CheckCircle2, Loader2 } from "lucide-react";
import { AuthShell } from "@/components/auth/AuthShell";
import { PasswordInput } from "@/components/auth/PasswordInput";
import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";

export default function NuevaClavePage() {
  const router = useRouter();
  const [password, setPassword] = React.useState("");
  const [confirm, setConfirm] = React.useState("");
  const [status, setStatus] = React.useState<
    "idle" | "saving" | "saved" | "error"
  >("idle");
  const [errorMessage, setErrorMessage] = React.useState("");

  const hasMinLength = password.length >= 8;
  const passwordsMatch = confirm.length > 0 && password === confirm;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (password.length < 8) {
      setStatus("error");
      setErrorMessage("La contraseña debe tener al menos 8 caracteres.");
      return;
    }
    if (password !== confirm) {
      setStatus("error");
      setErrorMessage("Las contraseñas no coinciden.");
      return;
    }

    setStatus("saving");
    setErrorMessage("");

    const supabase = createClient();
    const { error } = await supabase.auth.updateUser({ password });

    if (error) {
      setStatus("error");
      setErrorMessage(
        "Tu sesión de recuperación expiró o no es válida. Solicita un nuevo enlace."
      );
      return;
    }

    setStatus("saved");
    setTimeout(() => {
      router.push("/mi-cuenta");
      router.refresh();
    }, 1000);
  }

  return (
    <AuthShell
      variant="centered"
      backHref="/ingresar"
      backLabel="Volver a ingresar"
    >
      <div className="space-y-2">
        <h1 className="text-2xl font-extrabold tracking-tight text-[#023E8A] sm:text-3xl">
          Crea una contraseña nueva
        </h1>
        <p className="text-sm leading-relaxed text-[#4A5872] sm:text-base">
          Elige una contraseña de al menos 8 caracteres para tu cuenta de
          icibici.
        </p>
      </div>

      {status === "saved" ? (
        <div className="mt-6 flex items-start gap-2.5 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900">
          <CheckCircle2
            className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600"
            aria-hidden="true"
          />
          <span>
            Contraseña actualizada correctamente. Redirigiendo a tu cuenta...
          </span>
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
              htmlFor="new-password"
              className="text-xs font-bold uppercase tracking-wide text-[#023E8A]"
            >
              Nueva contraseña
            </label>
            <PasswordInput
              id="new-password"
              required
              minLength={8}
              autoComplete="new-password"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                if (status === "error") {
                  setStatus("idle");
                  setErrorMessage("");
                }
              }}
              hasError={status === "error" && password.length < 8}
              ariaDescribedBy="new-password-help"
              placeholder="Mínimo 8 caracteres"
            />
            <p
              id="new-password-help"
              className={cn(
                "flex items-center gap-1.5 text-xs transition-colors",
                hasMinLength ? "font-semibold text-emerald-700" : "text-[#4A5872]"
              )}
            >
              <Check
                className={cn(
                  "h-3.5 w-3.5 shrink-0",
                  hasMinLength ? "text-emerald-600" : "text-[#4A5872]/60"
                )}
                aria-hidden="true"
              />
              <span>
                Mínimo 8 caracteres
                {hasMinLength ? " (requisito cumplido)" : ""}
              </span>
            </p>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="confirm-password"
              className="text-xs font-bold uppercase tracking-wide text-[#023E8A]"
            >
              Confirmar contraseña
            </label>
            <PasswordInput
              id="confirm-password"
              required
              minLength={8}
              autoComplete="new-password"
              value={confirm}
              onChange={(e) => {
                setConfirm(e.target.value);
                if (status === "error") {
                  setStatus("idle");
                  setErrorMessage("");
                }
              }}
              hasError={status === "error" && password !== confirm}
              ariaDescribedBy="confirm-password-help"
              placeholder="Repite tu contraseña"
            />
            {confirm.length > 0 && (
              <p
                id="confirm-password-help"
                className={cn(
                  "flex items-center gap-1.5 text-xs",
                  passwordsMatch
                    ? "font-semibold text-emerald-700"
                    : "font-medium text-amber-700"
                )}
              >
                {passwordsMatch ? (
                  <>
                    <Check
                      className="h-3.5 w-3.5 shrink-0 text-emerald-600"
                      aria-hidden="true"
                    />
                    <span>Las contraseñas coinciden</span>
                  </>
                ) : (
                  <span>Debe coincidir con la nueva contraseña</span>
                )}
              </p>
            )}
          </div>

          <Button
            type="submit"
            size="lg"
            disabled={status === "saving"}
            className="w-full"
          >
            {status === "saving" ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                Guardando...
              </>
            ) : (
              "Guardar contraseña"
            )}
          </Button>
        </form>
      )}
    </AuthShell>
  );
}
