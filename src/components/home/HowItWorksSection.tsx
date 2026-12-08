"use client";

import * as React from "react";
import Image from "next/image";
import { AnimatePresence, LayoutGroup, motion } from "motion/react";
import { MaskedLines } from "@/components/motion/MaskedReveal";
import { EDITORIAL_EASE, TACTILE_SPRING } from "@/components/motion/presets";
import { cn } from "@/lib/utils";

interface StepItem {
  id: string;
  number: string;
  tabLabel: string;
  title: string;
  description: string;
  image: string;
  imageAlt: string;
}

const STEPS: StepItem[] = [
  {
    id: "paso-1",
    number: "01",
    tabLabel: "01 Filtra",
    title: "Filtra según tu bicicleta",
    description:
      "Elige servicio, comuna y tipo de bicicleta. Verás solo talleres compatibles.",
    image: "/images/woman-cyclist.jpg",
    imageAlt: "Mujer ciclista sonriendo junto a su bicicleta en un día soleado",
  },
  {
    id: "paso-2",
    number: "02",
    tabLabel: "02 Compara",
    title: "Compara tarifa fija y horario",
    description:
      "Revisa precios con IVA incluido, plazo estimado y bloques disponibles.",
    image: "/images/man-cyclist.jpg",
    imageAlt: "Ciclistas rodando en ruta bajo cielo despejado",
  },
  {
    id: "paso-3",
    number: "03",
    tabLabel: "03 Reserva",
    title: "Reserva y paga en línea",
    description:
      "Hora confirmada al instante. Reagenda o cancela gratis hasta 24 horas antes.",
    image: "/images/young-cyclists.jpg",
    imageAlt: "Jóvenes ciclistas pedaleando juntos y sonriendo",
  },
  {
    id: "paso-4",
    number: "04",
    tabLabel: "04 Retira con QR",
    title: "Retira con código QR",
    description:
      "Valida la entrega con tu QR, recibe el informe de piezas y evalúa al taller.",
    image: "/images/athlete-cycling.jpg",
    imageAlt: "Ciclistas deportistas conversando junto a sus bicicletas de ruta",
  },
];

export function HowItWorksSection() {
  const [activeIndex, setActiveIndex] = React.useState(0);
  const currentStep = STEPS[activeIndex];

  return (
    <section
      id="como-funciona"
      className="bg-[#023E8A] py-20 text-white sm:py-28"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <MaskedLines
            as="h2"
            inView
            lines={["Cómo funciona en 4 pasos"]}
            className="max-w-xl text-3xl font-extrabold tracking-tight text-white sm:text-4xl"
          />

          <LayoutGroup id="how-it-works-tabs">
            <div
              role="tablist"
              aria-label="Pasos para agendar en icibici"
              className="inline-flex flex-wrap gap-1.5 rounded-2xl border border-white/20 bg-white/10 p-1.5 lg:flex-nowrap lg:rounded-full"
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
                      "relative whitespace-nowrap rounded-xl px-4 py-2 text-xs font-semibold transition-colors duration-200 lg:rounded-full sm:text-sm cursor-pointer",
                      isActive ? "text-[#023E8A]" : "text-white/85 hover:text-white"
                    )}
                  >
                    {isActive && (
                      <motion.span
                        layoutId="how-it-works-pill"
                        transition={TACTILE_SPRING}
                        aria-hidden="true"
                        className="absolute inset-0 rounded-xl bg-white lg:rounded-full"
                      />
                    )}
                    <span className="relative z-10">{step.tabLabel}</span>
                  </button>
                );
              })}
            </div>
          </LayoutGroup>
        </div>

        {/* Clean split editorial card */}
        <div className="mt-10 grid grid-cols-1 overflow-hidden rounded-3xl bg-[#F7FBFE] text-[#0B132B] shadow-[0_24px_60px_rgba(2,62,138,0.28)] lg:grid-cols-12">
          <div className="flex flex-col justify-between gap-8 p-8 sm:p-12 lg:col-span-5">
            <AnimatePresence mode="wait">
              <motion.div
                key={currentStep.id}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.32, ease: EDITORIAL_EASE }}
                className="space-y-4"
              >
                <span className="text-xs font-bold uppercase tracking-widest text-[#0077B6]">
                  Paso {currentStep.number}
                </span>
                <h3 className="text-3xl font-extrabold leading-tight tracking-tight text-[#023E8A] sm:text-4xl">
                  {currentStep.title}
                </h3>
                <p className="text-base leading-relaxed text-[#4A5872]">
                  {currentStep.description}
                </p>
              </motion.div>
            </AnimatePresence>

            <div className="flex items-center justify-between border-t border-[#E6EFF6] pt-6">
              <span className="text-xs font-bold tracking-wider text-[#023E8A] tabular-nums">
                {currentStep.number} / 04
              </span>
              <LayoutGroup id="how-it-works-dots">
                <div className="flex items-center gap-2">
                  {STEPS.map((s, idx) => {
                    const isActive = idx === activeIndex;
                    return (
                      <button
                        key={s.id}
                        type="button"
                        aria-label={`Ir a ${s.title}`}
                        onClick={() => setActiveIndex(idx)}
                        className="relative h-2 w-6 overflow-hidden rounded-full bg-[#ADE8F4]/70 cursor-pointer"
                      >
                        {isActive && (
                          <motion.span
                            layoutId="how-it-works-dot"
                            transition={TACTILE_SPRING}
                            className="absolute inset-0 rounded-full bg-[#023E8A]"
                          />
                        )}
                      </button>
                    );
                  })}
                </div>
              </LayoutGroup>
            </div>
          </div>

          <div className="relative min-h-[300px] overflow-hidden sm:min-h-[420px] lg:col-span-7">
            <AnimatePresence mode="wait">
              <motion.div
                key={currentStep.image}
                initial={{ opacity: 0, scale: 1.05 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 1.02 }}
                transition={{ duration: 0.42, ease: EDITORIAL_EASE }}
                className="absolute inset-0"
              >
                <Image
                  src={currentStep.image}
                  alt={currentStep.imageAlt}
                  fill
                  sizes="(max-width: 1024px) 100vw, 58vw"
                  className="object-cover"
                />
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </div>
    </section>
  );
}
