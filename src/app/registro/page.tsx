import Link from "next/link";
import { ArrowLeft, Info, Lock, Mail, Phone, User } from "lucide-react";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export default function RegistroPage() {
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
              <Badge variant="ice">Registro rápido · 4 datos</Badge>
              <h1 className="text-2xl font-extrabold text-[#03045E]">
                Crea tu cuenta de ciclista
              </h1>
              <p className="text-sm text-[#4A5872]">
                Guarda tus bicicletas, consulta el estado de sus piezas y conserva tu historial de mantenciones.
              </p>
            </div>

            <div className="mt-5 flex items-start gap-2.5 rounded-2xl border border-[#90E0EF] bg-[#CAF0F8]/35 p-3.5 text-xs text-[#023E8A]">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#0077B6]" aria-hidden="true" />
              <span>
                Vista de Fase 1. El registro real con Supabase Auth y envío de verificación por correo se activará en la Fase 2.
              </span>
            </div>

            <form className="mt-6 space-y-4">
              <div className="space-y-1.5">
                <label htmlFor="reg-name" className="text-xs font-bold uppercase tracking-wide text-[#023E8A]">
                  Nombre completo
                </label>
                <div className="relative">
                  <User className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 text-[#4A5872]" aria-hidden="true" />
                  <input
                    id="reg-name"
                    type="text"
                    placeholder="Camila Rojas"
                    className="h-11 w-full rounded-xl border border-[#ADE8F4] bg-[#F7FBFE] pl-10 pr-3.5 text-sm text-[#0B132B]"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="reg-email" className="text-xs font-bold uppercase tracking-wide text-[#023E8A]">
                  Correo electrónico
                </label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 text-[#4A5872]" aria-hidden="true" />
                  <input
                    id="reg-email"
                    type="email"
                    placeholder="camila@correo.cl"
                    className="h-11 w-full rounded-xl border border-[#ADE8F4] bg-[#F7FBFE] pl-10 pr-3.5 text-sm text-[#0B132B]"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="reg-phone" className="text-xs font-bold uppercase tracking-wide text-[#023E8A]">
                  Teléfono móvil
                </label>
                <div className="relative">
                  <Phone className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 text-[#4A5872]" aria-hidden="true" />
                  <input
                    id="reg-phone"
                    type="tel"
                    placeholder="+56 9 1234 5678"
                    className="h-11 w-full rounded-xl border border-[#ADE8F4] bg-[#F7FBFE] pl-10 pr-3.5 text-sm text-[#0B132B]"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="reg-password" className="text-xs font-bold uppercase tracking-wide text-[#023E8A]">
                  Contraseña (mínimo 8 caracteres)
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 text-[#4A5872]" aria-hidden="true" />
                  <input
                    id="reg-password"
                    type="password"
                    placeholder="••••••••"
                    className="h-11 w-full rounded-xl border border-[#ADE8F4] bg-[#F7FBFE] pl-10 pr-3.5 text-sm text-[#0B132B]"
                  />
                </div>
              </div>

              <p className="text-xs text-[#4A5872]">
                Al crear tu cuenta aceptas los{" "}
                <Link href="/terminos" className="font-semibold text-[#0077B6] underline">
                  Términos y condiciones
                </Link>
                .
              </p>

              <Button type="button" size="lg" disabled className="w-full">
                Crear cuenta (disponible en Fase 2)
              </Button>
            </form>

            <p className="mt-6 border-t border-[#E6EFF6] pt-5 text-center text-sm text-[#4A5872]">
              ¿Ya tienes cuenta?{" "}
              <Link href="/ingresar" className="font-bold text-[#0077B6] hover:text-[#03045E]">
                Ingresar
              </Link>
            </p>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
