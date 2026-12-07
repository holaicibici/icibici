import Link from "next/link";
import { ArrowLeft, Info, Lock, Mail } from "lucide-react";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export default function IngresarPage() {
  return (
    <div className="flex min-h-screen flex-col bg-[#F7FBFE]">
      <Navbar />

      <main className="flex-1 py-12 sm:py-16">
        <div className="mx-auto max-w-md px-4 sm:px-6">
          <Link
            href="/"
            className="mb-6 inline-flex items-center gap-2 text-sm font-semibold text-[#0077B6] hover:text-[#03045E]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Volver al inicio
          </Link>

          <div className="rounded-3xl border border-[#ADE8F4] bg-white p-7 shadow-[0_14px_40px_rgba(3,4,94,0.07)] sm:p-8">
            <div className="space-y-2">
              <Badge variant="ice">Cuenta de ciclista</Badge>
              <h1 className="text-2xl font-extrabold text-[#03045E]">
                Ingresa a tu cuenta
              </h1>
              <p className="text-sm text-[#4A5872]">
                Accede a tus bicicletas guardadas, tus reservas activas y el historial de cada visita.
              </p>
            </div>

            <div className="mt-5 flex items-start gap-2.5 rounded-2xl border border-[#90E0EF] bg-[#CAF0F8]/35 p-3.5 text-xs text-[#023E8A]">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#0077B6]" aria-hidden="true" />
              <span>
                Vista de Fase 1. La autenticación real con Supabase Auth y recuperación de contraseña se activará en la Fase 2.
              </span>
            </div>

            <form className="mt-6 space-y-4">
              <div className="space-y-1.5">
                <label htmlFor="login-email" className="text-xs font-bold uppercase tracking-wide text-[#023E8A]">
                  Correo electrónico
                </label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 text-[#4A5872]" aria-hidden="true" />
                  <input
                    id="login-email"
                    type="email"
                    placeholder="camila@correo.cl"
                    className="h-11 w-full rounded-xl border border-[#ADE8F4] bg-[#F7FBFE] pl-10 pr-3.5 text-sm text-[#0B132B]"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label htmlFor="login-password" className="text-xs font-bold uppercase tracking-wide text-[#023E8A]">
                    Contraseña
                  </label>
                  <span className="text-xs font-semibold text-[#4A5872]">
                    Recuperación en Fase 2
                  </span>
                </div>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 text-[#4A5872]" aria-hidden="true" />
                  <input
                    id="login-password"
                    type="password"
                    placeholder="••••••••"
                    className="h-11 w-full rounded-xl border border-[#ADE8F4] bg-[#F7FBFE] pl-10 pr-3.5 text-sm text-[#0B132B]"
                  />
                </div>
              </div>

              <Button type="button" size="lg" disabled className="w-full">
                Ingresar (disponible en Fase 2)
              </Button>
            </form>

            <p className="mt-6 border-t border-[#E6EFF6] pt-5 text-center text-sm text-[#4A5872]">
              ¿Aún no tienes cuenta?{" "}
              <Link href="/registro" className="font-bold text-[#0077B6] hover:text-[#03045E]">
                Crear cuenta gratis
              </Link>
            </p>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
