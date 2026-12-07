"use client";

import * as React from "react";
import Link from "next/link";
import { AlertCircle, ArrowLeft, CheckCircle2, Mail } from "lucide-react";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/client";

export default function RecuperarClavePage() {
  const [email, setEmail] = React.useState("");
  const [status, setStatus] = React.useState<"idle" | "sending" | "sent" | "error">("idle");
  const [errorMessage, setErrorMessage] = React.useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!email.trim()) return;

    setStatus("sending");
    setErrorMessage("");

    const supabase = createClient();
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim().toLowerCase(), {
      redirectTo: `${window.location.origin}/auth/callback?next=/recuperar-clave/nueva`,
    });

    if (error) {
      setStatus("error");
      setErrorMessage("No pudimos enviar el enlace en este momento. Inténtalo nuevamente en unos minutos.");
      return;
    }

    setStatus("sent");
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
              <Badge variant="ice">Recuperación de acceso</Badge>
              <h1 className="text-2xl font-extrabold text-[#023E8A]">
                Recuperar contraseña
              </h1>
              <p className="text-sm text-[#4A5872]">
                Ingresa el correo con el que te registraste y te enviaremos un enlace para definir una contraseña nueva.
              </p>
            </div>

            {status === "sent" ? (
              <div className="mt-6 space-y-4">
                <div className="flex items-start gap-2.5 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900">
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" aria-hidden="true" />
                  <div>
                    <p className="font-bold">Revisa tu correo</p>
                    <p className="mt-1 text-xs leading-relaxed">
                      Si existe una cuenta asociada a <strong>{email}</strong>, recibirás un enlace para crear una contraseña nueva.
                    </p>
                  </div>
                </div>
                <Link
                  href="/ingresar"
                  className="inline-flex h-11 w-full items-center justify-center rounded-full bg-[#023E8A] px-5 text-sm font-semibold text-white hover:bg-[#023E8A]"
                >
                  Volver a ingresar
                </Link>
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
                    htmlFor="recover-email"
                    className="text-xs font-bold uppercase tracking-wide text-[#023E8A]"
                  >
                    Correo electrónico
                  </label>
                  <div className="relative">
                    <Mail
                      className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 text-[#4A5872]"
                      aria-hidden="true"
                    />
                    <input
                      id="recover-email"
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="camila@correo.cl"
                      className="h-11 w-full rounded-xl border border-[#ADE8F4] bg-[#F7FBFE] pl-10 pr-3.5 text-sm text-[#0B132B] focus:border-[#0077B6] focus:bg-white"
                    />
                  </div>
                </div>

                <Button
                  type="submit"
                  size="lg"
                  disabled={status === "sending"}
                  className="w-full"
                >
                  {status === "sending" ? "Enviando enlace..." : "Enviar enlace"}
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
