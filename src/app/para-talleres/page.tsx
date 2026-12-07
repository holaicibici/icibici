import Link from "next/link";
import { ArrowLeft, CalendarCheck, Filter, QrCode, Wrench } from "lucide-react";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { Badge } from "@/components/ui/badge";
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
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 space-y-10">
          <div>
            <Link
              href="/"
              className="inline-flex items-center gap-2 text-sm font-semibold text-[#0077B6] hover:text-[#03045E]"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              ¿Eres ciclista? Volver al inicio
            </Link>
          </div>

          <div className="rounded-3xl bg-gradient-to-br from-[#03045E] to-[#023E8A] p-8 text-white shadow-xl sm:p-12">
            <Badge variant="cyan">icibici Talleres · Próxima apertura en Fase 4</Badge>
            <h1 className="mt-4 text-3xl font-extrabold tracking-tight sm:text-4xl">
              Inscribe tu taller en icibici
            </h1>
            <p className="mt-3 max-w-2xl text-base leading-relaxed text-[#CAF0F8]">
              Publica tus servicios con precio fijo, define qué bicicletas atiendes y recibe reservas confirmadas según tu capacidad diaria de taller.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            {WORKSHOP_BENEFITS.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="rounded-2xl border border-[#ADE8F4] bg-white p-6 shadow-[0_6px_24px_rgba(3,4,94,0.04)]"
                >
                  <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#CAF0F8] text-[#03045E]">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <h2 className="mt-4 text-lg font-bold text-[#03045E]">{item.title}</h2>
                  <p className="mt-1.5 text-sm leading-relaxed text-[#4A5872]">
                    {item.description}
                  </p>
                </div>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#90E0EF] bg-[#CAF0F8]/35 p-6">
            <p className="text-sm font-medium text-[#023E8A]">
              El flujo completo de inscripción (`T1–T5`) y gestión diaria (`T6–T9`) se construirá en la Fase 4 del proyecto.
            </p>
            <Link
              href="/"
              className={cn(buttonVariants({ variant: "primary", size: "md" }))}
            >
              Volver al inicio
            </Link>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
