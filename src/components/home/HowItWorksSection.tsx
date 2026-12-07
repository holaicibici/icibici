"use client";

import * as React from "react";
import Image from "next/image";
import { CalendarCheck2, Filter, QrCode, SlidersHorizontal } from "lucide-react";
import { cn } from "@/lib/utils";

interface StepItem {
  id: string;
  number: string;
  tabLabel: string;
  title: string;
  description: string;
  image: string;
  imageAlt: string;
  highlight: string;
  icon: React.ComponentType<{ className?: string }>;
}

const STEPS: StepItem[] = [
  {
    id: "paso-1",
    number: "01",
    tabLabel: "01 Filtra por tu bicicleta",
    title: "Filtra según tu bicicleta",
    description:
      "Eliges el servicio, tu comuna y el tipo de bicicleta. Te mostramos únicamente talleres que trabajan con esos frenos y transmisiones.",
    image: "/images/woman-cyclist.jpg",
    imageAlt: "Mujer ciclista sonriendo junto a su bicicleta en un día soleado",
    highlight: "Compatible con 6 tipos de bicicleta",
    icon: Filter,
  },
  {
    id: "paso-2",
    number: "02",
    tabLabel: "02 Compara tarifa y hora",
    title: "Compara tarifa fija y disponibilidad",
    description:
      "Cada taller publica su precio final con IVA incluido, el plazo estimado de entrega y los horarios disponibles para recibir tu bicicleta.",
    image: "/images/man-cyclist.jpg",
    imageAlt: "Ciclistas rodando en ruta bajo cielo despejado",
    highlight: "Precios fijos visibles antes de reservar",
    icon: SlidersHorizontal,
  },
  {
    id: "paso-3",
    number: "03",
    tabLabel: "03 Reserva en línea",
    title: "Reserva y paga en línea",
    description:
      "Tu hora queda confirmada al instante. Si necesitas hacer un cambio, puedes reagendar una vez sin costo o cancelar con devolución total hasta 24 horas antes.",
    image: "/images/young-cyclists.jpg",
    imageAlt: "Jóvenes ciclistas pedaleando juntos y sonriendo",
    highlight: "Confirmación inmediata según cupos",
    icon: CalendarCheck2,
  },
  {
    id: "paso-4",
    number: "04",
    tabLabel: "04 Retira con código QR",
    title: "Retira con código QR",
    description:
      "Cuando tu bicicleta está lista, te avisamos por correo o WhatsApp. Al retirarla presentas tu código QR en el taller para validar la entrega, guardar el informe de componentes en tu perfil y habilitar tu evaluación del servicio.",
    image: "/images/athlete-cycling.jpg",
    imageAlt: "Ciclistas deportistas conversando junto a sus bicicletas de ruta",
    highlight: "Entrega verificada y ficha actualizada",
    icon: QrCode,
  },
];

export function HowItWorksSection() {
  const [activeIndex, setActiveIndex] = React.useState(0);
  const currentStep = STEPS[activeIndex];
  const StepIcon = currentStep.icon;

  return (
    <section
      id="como-funciona"
      className="relative overflow-hidden bg-[#03045E] py-16 text-white sm:py-24"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-24 top-0 h-80 w-80 rounded-full bg-[#0077B6]/35 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-24 bottom-0 h-96 w-96 rounded-full bg-[#00B4D8]/20 blur-3xl"
      />

      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-3xl space-y-3">
          <span className="inline-flex items-center rounded-full border border-[#48CAE4]/35 bg-[#023E8A] px-3.5 py-1 text-xs font-semibold tracking-wide text-[#90E0EF]">
            Cómo funciona icibici
          </span>
          <h2 className="text-3xl font-bold tracking-tight text-white sm:text-4xl">
            Reserva tu hora y retira con código QR en 4 pasos
          </h2>
        </div>

        {/* Interactive pill tabs */}
        <div
          role="tablist"
          aria-label="Pasos para agendar en icibici"
          className="mt-8 inline-flex w-full flex-wrap gap-1.5 rounded-2xl border border-white/15 bg-[#023E8A]/60 p-1.5 lg:w-auto lg:flex-nowrap lg:rounded-full"
        >
          {STEPS.map((step, index) => {
            const isActive = index === activeIndex;
            return (
              <button
                key={step.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setActiveIndex(index)}
                className={cn(
                  "whitespace-nowrap rounded-xl px-3.5 py-2.5 text-xs font-semibold transition-all lg:rounded-full sm:text-sm cursor-pointer",
                  isActive
                    ? "bg-[#CAF0F8] text-[#03045E] shadow-sm"
                    : "text-[#ADE8F4] hover:bg-white/10 hover:text-white"
                )}
              >
                {step.tabLabel}
              </button>
            );
          })}
        </div>

        {/* Featured split card */}
        <div className="mt-8 grid grid-cols-1 overflow-hidden rounded-3xl border border-[#48CAE4]/30 bg-gradient-to-br from-[#023E8A] to-[#0077B6] shadow-2xl lg:grid-cols-12">
          <div className="flex flex-col justify-between gap-6 p-7 sm:p-10 lg:col-span-6">
            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <span className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-[#00B4D8] text-[#03045E]">
                  <StepIcon className="h-5 w-5" aria-hidden="true" />
                </span>
                <span className="text-xs font-bold uppercase tracking-widest text-[#90E0EF]">
                  Paso {currentStep.number}
                </span>
              </div>

              <h3 className="text-2xl font-bold leading-tight text-white sm:text-3xl">
                {currentStep.title}
              </h3>

              <p className="text-base leading-relaxed text-[#CAF0F8]">
                {currentStep.description}
              </p>
            </div>

            <div className="flex items-center justify-between border-t border-white/15 pt-5">
              <span className="text-xs font-semibold text-[#90E0EF]">
                {currentStep.highlight}
              </span>
              <div className="flex gap-2">
                {STEPS.map((s, idx) => (
                  <button
                    key={s.id}
                    type="button"
                    aria-label={`Ir al ${s.tabLabel}`}
                    onClick={() => setActiveIndex(idx)}
                    className={cn(
                      "h-2.5 rounded-full transition-all cursor-pointer",
                      idx === activeIndex ? "w-7 bg-[#00B4D8]" : "w-2.5 bg-white/30 hover:bg-white/50"
                    )}
                  />
                ))}
              </div>
            </div>
          </div>

          <div className="relative min-h-[260px] sm:min-h-[340px] lg:col-span-6">
            <Image
              src={currentStep.image}
              alt={currentStep.imageAlt}
              fill
              sizes="(max-width: 1024px) 100vw, 50vw"
              className="object-cover"
            />
          </div>
        </div>

        {/* All 4 steps scannable summary strip */}
        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map((step, index) => {
            const isSelected = index === activeIndex;
            return (
              <button
                key={step.id}
                type="button"
                onClick={() => setActiveIndex(index)}
                className={cn(
                  "rounded-2xl border p-5 text-left transition-all cursor-pointer",
                  isSelected
                    ? "border-[#00B4D8] bg-[#023E8A]/85"
                    : "border-white/10 bg-white/5 hover:border-[#48CAE4]/40 hover:bg-white/10"
                )}
              >
                <span className="text-xs font-bold text-[#48CAE4]">PASO {step.number}</span>
                <p className="mt-1.5 text-base font-bold text-white">{step.title}</p>
                <p className="mt-1.5 line-clamp-3 text-xs leading-relaxed text-[#ADE8F4]">
                  {step.description}
                </p>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
