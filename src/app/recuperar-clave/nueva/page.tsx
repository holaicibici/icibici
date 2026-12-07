"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertCircle, ArrowLeft, CheckCircle2, Lock } from "lucide-react";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/client";

export default function NuevaClavePage() {
  const router = useRouter();
  const [password, setPassword] = React.useState("");
  const [confirm, setConfirm] = React.useState("");
  const [status, setStatus] = React.useState<"idle" | "saving" | "saved" | "error">("idle");
  const [errorMessage, setErrorMessage] = React.useState("");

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
      setErrorMessage("Tu sesión de recuperación expiró o no es válida. Solicita un nuevo enlace.");
      return;
    }

    setStatus("saved");
    setTimeout(() => {
      router.push("/mi-cuenta");
      router.refresh();
    }, 1000);
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#F7FBFE]">
      <Navbar />

      <main className="flex-1 py-12 sm:py-16">
        <div className="mx-auto max-w-md px-4 sm:px-6">
          <Link
            href="/ingresar"
            className="mb-6 inline-flex items-center gap-2 text-sm font-semibold text-[#0077B6] hover:text-[#023E8A]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Volver a ingresar
          </Link>

          <div className="rounded-3xl border border-[#ADE8F4] bg-white p-7 shadow-[0_14px_40px_rgba(3,4,94,0.07)] sm:p-8">
            <div className="space-y-2">
              <Badge variant="ice">Seguridad</Badge>
              <h1 className="text-2xl font-extrabold text-[#023E8A]">
                Crea una contraseña nueva
              </h1>
              <p className="text-sm text-[#4A5872]">
                Elige una contraseña de al menos 8 caracteres para tu cuenta de icibici.
              </p>
            </div>

            {status === "saved" ? (
              <div className="mt-6 flex items-start gap-2.5 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900">
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" aria-hidden="true" />
                <span>Contraseña actualizada correctamente. Redirigiendo a tu cuenta...</span>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="mt-6 space-y-4">
                {status === "error" && (
                  <div className="flex items-start gap-2.5 rounded-2xl border border-rose-200 bg-rose-50 p-3.5 text-xs text-rose-900">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" aria-hidden="true" />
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
                  <div className="relative">
                    <Lock
                      className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 text-[#4A5872]"
                      aria-hidden="true"
                    />
                    <input
                      id="new-password"
                      type="password"
                      required
                      minLength={8}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Mínimo 8 caracteres"
                      className="h-11 w-full rounded-xl border border-[#ADE8F4] bg-[#F7FBFE] pl-10 pr-3.5 text-sm text-[#0B132B] focus:border-[#0077B6] focus:bg-white"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="confirm-password"
                    className="text-xs font-bold uppercase tracking-wide text-[#023E8A]"
                  >
                    Confirmar contraseña
                  </label>
                  <div className="relative">
                    <Lock
                      className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 text-[#4A5872]"
                      aria-hidden="true"
                    />
                    <input
                      id="confirm-password"
                      type="password"
                      required
                      minLength={8}
                      value={confirm}
                      onChange={(e) => setConfirm(e.target.value)}
                      placeholder="Repite tu contraseña"
                      className="h-11 w-full rounded-xl border border-[#ADE8F4] bg-[#F7FBFE] pl-10 pr-3.5 text-sm text-[#0B132B] focus:border-[#0077B6] focus:bg-white"
                    />
                  </div>
                </div>

                <Button
                  type="submit"
                  size="lg"
                  disabled={status === "saving"}
                  className="w-full"
                >
                  {status === "saving" ? "Guardando..." : "Guardar contraseña"}
                </Button>
              </form>
            )}
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
