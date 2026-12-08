import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  CalendarCheck,
  Filter,
  LogIn,
  QrCode,
  Wrench,
} from "lucide-react";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const WORKSHOP_BENEFITS = [
  {
    icon: Wrench,
    title: "Servicios con precio fijo",
    description:
      "Publicas tus tarifas con IVA incluido y el plazo estimado de entrega sobre un catálogo claro.",
  },
  {
    icon: Filter,
    title: "Solo bicicletas que atiendes",
    description:
      "Defines marcas, tipos de bicicleta, frenos y transmisiones compatibles para recibir reservas precisas.",
  },
  {
    icon: CalendarCheck,
    title: "Agenda con cupos diarios",
    description:
      "Configuras horarios de recepción, bloqueos por feriados o vacaciones y capacidad máxima por día.",
  },
  {
    icon: QrCode,
    title: "Cierre con pauta y código QR",
    description:
      "Registras el estado de componentes en 3 niveles y validas la entrega escaneando el código QR del ciclista.",
  },
];

export default function ParaTalleresPage() {
  return (
    <div className="flex min-h-screen flex-col bg-[#F7FBFE]">
      <Navbar />

      <main className="flex-1 py-12 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-10">
          <div>
            <Link
              href="/"
              className="inline-flex items-center gap-2 text-sm font-semibold text-[#0077B6] hover:text-[#023E8A]"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              ¿Eres ciclista? Volver al inicio
            </Link>
          </div>

          <section className="rounded-3xl bg-[#023E8A] p-8 text-white shadow-xl sm:p-14">
            <div className="max-w-3xl space-y-5">
              <h1 className="text-3xl font-extrabold tracking-tight sm:text-5xl sm:leading-[1.08]">
                Inscribe tu taller en icibici y recibe reservas confirmadas
              </h1>
              <p className="max-w-2xl text-base leading-relaxed text-[#CAF0F8] sm:text-lg">
                Publica tus servicios con precio fijo IVA incluido, define qué bicicletas atiendes y controla entregas con código QR según tu capacidad diaria.
              </p>

              <div className="flex flex-wrap gap-3 pt-2">
                <Link
                  href="/talleres/inscribir"
                  className={cn(
                    buttonVariants({ variant: "white", size: "lg" }),
                    "px-7"
                  )}
                >
                  Inscribir mi taller
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <Link
                  href="/ingresar?next=/talleres"
                  className={cn(
                    buttonVariants({ variant: "accent", size: "lg" }),
                    "px-6"
                  )}
                >
                  <LogIn className="h-4 w-4" aria-hidden="true" />
                  Ingresar a mi panel
                </Link>
              </div>
            </div>
          </section>

          <section className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {WORKSHOP_BENEFITS.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="rounded-3xl border border-[#ADE8F4] bg-white p-6 shadow-[0_6px_24px_rgba(2,62,138,0.04)]"
                >
                  <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#CAF0F8] text-[#023E8A]">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <h2 className="mt-4 text-lg font-bold text-[#023E8A]">{item.title}</h2>
                  <p className="mt-1.5 text-sm leading-relaxed text-[#4A5872]">
                    {item.description}
                  </p>
                </div>
              );
            })}
          </section>

          <section className="flex flex-col justify-between gap-4 rounded-3xl border border-[#90E0EF] bg-[#CAF0F8]/35 p-6 sm:flex-row sm:items-center sm:p-8">
            <div className="space-y-1">
              <h2 className="text-lg font-bold text-[#023E8A]">
                ¿Listo para sumar tu taller?
              </h2>
              <p className="text-sm text-[#4A5872]">
                Completa tu inscripción en minutos. El equipo de icibici revisará tus datos antes de publicar tu ficha en el buscador.
              </p>
            </div>
            <Link
              href="/talleres/inscribir"
              className={cn(
                buttonVariants({ variant: "primary", size: "md" }),
                "shrink-0"
              )}
            >
              Comenzar inscripción
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </section>
        </div>
      </main>

      <Footer />
    </div>
  );
}
