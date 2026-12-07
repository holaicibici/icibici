"use client";

import * as React from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { AlertCircle, ArrowLeft, Lock, Mail, Phone, User } from "lucide-react";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { signUpAction, type RegisterActionState } from "./actions";

const initialState: RegisterActionState = {};

function RegistroForm() {
  const searchParams = useSearchParams();
  const nextPath = searchParams.get("next") ?? "";
  const [state, formAction, isPending] = React.useActionState(
    signUpAction,
    initialState
  );

  const loginHref = nextPath
    ? `/ingresar?next=${encodeURIComponent(nextPath)}`
    : "/ingresar";

  return (
    <div className="rounded-3xl border border-[#ADE8F4] bg-white p-7 shadow-[0_14px_40px_rgba(3,4,94,0.07)] sm:p-8">
      <div className="space-y-2">
        <Badge variant="ice">Registro rápido · 4 datos</Badge>
        <h1 className="text-2xl font-extrabold text-[#023E8A]">
          Crea tu cuenta de ciclista
        </h1>
        <p className="text-sm text-[#4A5872]">
          Guarda tus bicicletas, consulta el estado de sus piezas y conserva tu historial de mantenciones.
        </p>
      </div>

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
            htmlFor="reg-name"
            className="text-xs font-bold uppercase tracking-wide text-[#023E8A]"
          >
            Nombre completo
          </label>
          <div className="relative">
            <User
              className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 text-[#4A5872]"
              aria-hidden="true"
            />
            <input
              id="reg-name"
              name="full_name"
              type="text"
              required
              autoComplete="name"
              placeholder="Camila Rojas"
              className="h-11 w-full rounded-xl border border-[#ADE8F4] bg-[#F7FBFE] pl-10 pr-3.5 text-sm text-[#0B132B] focus:border-[#0077B6] focus:bg-white"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="reg-email"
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
              id="reg-email"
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
          <label
            htmlFor="reg-phone"
            className="text-xs font-bold uppercase tracking-wide text-[#023E8A]"
          >
            Teléfono móvil
          </label>
          <div className="relative">
            <Phone
              className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 text-[#4A5872]"
              aria-hidden="true"
            />
            <input
              id="reg-phone"
              name="phone"
              type="tel"
              autoComplete="tel"
              placeholder="+56 9 1234 5678"
              className="h-11 w-full rounded-xl border border-[#ADE8F4] bg-[#F7FBFE] pl-10 pr-3.5 text-sm text-[#0B132B] focus:border-[#0077B6] focus:bg-white"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="reg-password"
            className="text-xs font-bold uppercase tracking-wide text-[#023E8A]"
          >
            Contraseña (mínimo 8 caracteres)
          </label>
          <div className="relative">
            <Lock
              className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 text-[#4A5872]"
              aria-hidden="true"
            />
            <input
              id="reg-password"
              name="password"
              type="password"
              required
              minLength={8}
              autoComplete="new-password"
              placeholder="••••••••"
              className="h-11 w-full rounded-xl border border-[#ADE8F4] bg-[#F7FBFE] pl-10 pr-3.5 text-sm text-[#0B132B] focus:border-[#0077B6] focus:bg-white"
            />
          </div>
        </div>

        <label className="flex items-start gap-2.5 text-xs leading-relaxed text-[#4A5872] cursor-pointer">
          <input
            type="checkbox"
            name="accept_terms"
            required
            className="mt-0.5 h-4 w-4 rounded border-[#ADE8F4] text-[#023E8A]"
          />
          <span>
            Acepto los{" "}
            <Link href="/terminos" className="font-semibold text-[#0077B6] underline">
              Términos y condiciones
            </Link>{" "}
            y el uso de mis datos para gestionar mis reservas y bicicletas.
          </span>
        </label>

        <Button type="submit" size="lg" disabled={isPending} className="w-full">
          {isPending ? "Creando cuenta..." : "Crear cuenta gratis"}
        </Button>
      </form>

      <p className="mt-6 border-t border-[#E6EFF6] pt-5 text-center text-sm text-[#4A5872]">
        ¿Ya tienes cuenta?{" "}
        <Link href={loginHref} className="font-bold text-[#0077B6] hover:text-[#023E8A]">
          Ingresar
        </Link>
      </p>
    </div>
  );
}

export default function RegistroPage() {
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
                Cargando formulario de registro...
              </div>
            }
          >
            <RegistroForm />
          </React.Suspense>
        </div>
      </main>

      <Footer />
    </div>
  );
}
