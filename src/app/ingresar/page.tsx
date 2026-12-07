"use client";

import * as React from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { AlertCircle, ArrowLeft, CheckCircle2, Lock, Mail } from "lucide-react";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { signInAction, type AuthActionState } from "./actions";

const initialState: AuthActionState = {};

function IngresarForm() {
  const searchParams = useSearchParams();
  const nextPath = searchParams.get("next") ?? "";
  const urlError = searchParams.get("error");
  const verified = searchParams.get("verified");
  const [state, formAction, isPending] = React.useActionState(
    signInAction,
    initialState
  );

  const registerHref = nextPath
    ? `/registro?next=${encodeURIComponent(nextPath)}`
    : "/registro";

  return (
    <div className="rounded-3xl border border-[#ADE8F4] bg-white p-7 shadow-[0_14px_40px_rgba(3,4,94,0.07)] sm:p-8">
      <div className="space-y-2">
        <Badge variant="ice">Cuenta de ciclista</Badge>
        <h1 className="text-2xl font-extrabold text-[#023E8A]">
          Ingresa a tu cuenta
        </h1>
        <p className="text-sm text-[#4A5872]">
          Accede a tus bicicletas guardadas, tus reservas activas y el historial de cada visita.
        </p>
      </div>

      {verified === "1" && (
        <div className="mt-5 flex items-start gap-2.5 rounded-2xl border border-emerald-200 bg-emerald-50 p-3.5 text-xs text-emerald-900">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
          <span>Tu correo quedó verificado. Ya puedes ingresar a tu cuenta.</span>
        </div>
      )}

      {urlError === "link-invalido" && (
        <div className="mt-5 flex items-start gap-2.5 rounded-2xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-900">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" aria-hidden="true" />
          <span>
            El enlace de verificación expiró o ya fue utilizado. Inicia sesión o solicita uno nuevo.
          </span>
        </div>
      )}

      {state.error && (
        <div
          role="alert"
          className="mt-5 flex items-start gap-2.5 rounded-2xl border border-rose-200 bg-rose-50 p-3.5 text-xs font-medium text-rose-900"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" aria-hidden="true" />
          <span>{state.error}</span>
        </div>
      )}

      <form action={formAction} className="mt-6 space-y-4">
        <input type="hidden" name="next" value={nextPath} />

        <div className="space-y-1.5">
          <label
            htmlFor="login-email"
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
              id="login-email"
              name="email"
              type="email"
              required
              autoComplete="email"
              placeholder="camila@correo.cl"
              className="h-11 w-full rounded-xl border border-[#ADE8F4] bg-[#F7FBFE] pl-10 pr-3.5 text-sm text-[#0B132B] focus:border-[#0077B6] focus:bg-white"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <label
              htmlFor="login-password"
              className="text-xs font-bold uppercase tracking-wide text-[#023E8A]"
            >
              Contraseña
            </label>
            <Link
              href="/recuperar-clave"
              className="text-xs font-semibold text-[#0077B6] hover:text-[#023E8A]"
            >
              Olvidé mi contraseña
            </Link>
          </div>
          <div className="relative">
            <Lock
              className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 text-[#4A5872]"
              aria-hidden="true"
            />
            <input
              id="login-password"
              name="password"
              type="password"
              required
              autoComplete="current-password"
              placeholder="••••••••"
              className="h-11 w-full rounded-xl border border-[#ADE8F4] bg-[#F7FBFE] pl-10 pr-3.5 text-sm text-[#0B132B] focus:border-[#0077B6] focus:bg-white"
            />
          </div>
        </div>

        <Button type="submit" size="lg" disabled={isPending} className="w-full">
          {isPending ? "Ingresando..." : "Ingresar"}
        </Button>
      </form>

      <p className="mt-6 border-t border-[#E6EFF6] pt-5 text-center text-sm text-[#4A5872]">
        ¿Aún no tienes cuenta?{" "}
        <Link href={registerHref} className="font-bold text-[#0077B6] hover:text-[#023E8A]">
          Crear cuenta gratis
        </Link>
      </p>
    </div>
  );
}

export default function IngresarPage() {
  return (
    <div className="flex min-h-screen flex-col bg-[#F7FBFE]">
      <Navbar />

      <main className="flex-1 py-12 sm:py-16">
        <div className="mx-auto max-w-md px-4 sm:px-6">
          <Link
            href="/"
            className="mb-6 inline-flex items-center gap-2 text-sm font-semibold text-[#0077B6] hover:text-[#023E8A]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Volver al inicio
          </Link>

          <React.Suspense
            fallback={
              <div className="rounded-3xl border border-[#ADE8F4] bg-white p-8 text-sm text-[#4A5872]">
                Cargando formulario de ingreso...
              </div>
            }
          >
            <IngresarForm />
          </React.Suspense>
        </div>
      </main>

      <Footer />
    </div>
  );
}
