import type { Metadata } from "next";
import Image from "next/image";
import {
  ArrowRight,
  BadgeDollarSign,
  BellRing,
  CalendarCheck2,
  CalendarX2,
  ClipboardList,
  LogIn,
  MessageSquareOff,
  Repeat,
  ShieldCheck,
  Star,
  UserRoundX,
  Users,
} from "lucide-react";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { Accordion, type AccordionItemData } from "@/components/ui/accordion";
import { MagneticButton } from "@/components/motion/MagneticButton";
import {
  EditorialFade,
  MaskedLines,
  StaggerGroup,
  StaggerItem,
} from "@/components/motion/MaskedReveal";
import { ParallaxMedia } from "@/components/motion/ParallaxMedia";
import { SpotlightCard } from "@/components/motion/SpotlightCard";

export const metadata: Metadata = {
  title: "icibici para talleres | Vende más y ordena tu agenda sin costo inicial",
  description:
    "Más clientes, menos horas perdidas en WhatsApp y más ventas para tu taller de bicicletas. Te sumas gratis y pagas solo cuando icibici te genera ventas.",
};

const PAIN_POINTS = [
  {
    icon: CalendarX2,
    metric: "2 de cada 10",
    metricLabel: "horas agendadas se pierden",
    title: "Horas que se caen",
    description:
      "Casi 2 de cada 10 horas agendadas se pierden por mensajes cruzados y olvidos.",
  },
  {
    icon: MessageSquareOff,
    metric: "WhatsApp",
    metricLabel: "tiempo fuera del banco",
    title: "El día se va en el teléfono",
    description:
      "Horas respondiendo WhatsApp para coordinar, en vez de estar en el banco de trabajo.",
  },
  {
    icon: UserRoundX,
    metric: "7 de cada 10",
    metricLabel: "no regresan planificados",
    title: "Clientes que no vuelven",
    description:
      "Sin recordatorios, 7 de cada 10 no regresan de forma planificada.",
  },
] as const;

const WORKSHOP_STEPS = [
  {
    number: "01",
    title: "Te registras gratis.",
    description: "Creas el perfil de tu taller en minutos.",
  },
  {
    number: "02",
    title: "Recibes tus horas.",
    description: "Los ciclistas agendan y llegan con su bici y su historial.",
  },
  {
    number: "03",
    title: "Haces tu trabajo.",
    description:
      "Registras lo realizado e icibici lo convierte en un reporte para el cliente.",
  },
  {
    number: "04",
    title: "Creces.",
    description:
      "Más recurrencia, más reseñas y más clientes nuevos cada mes.",
  },
] as const;

const WORKSHOP_BENEFITS = [
  {
    icon: Users,
    kicker: "Clientes nuevos",
    title: "Ciclistas que buscan taller te encuentran a ti",
    description:
      "Apareces cuando buscan servicio, comuna y tipo de bici, con tu precio a la vista.",
  },
  {
    icon: ClipboardList,
    kicker: "Agenda ordenada",
    title: "Cada hora llega con el motivo y el historial de la bici",
    description: "Sabes qué viene antes de que la bici entre al taller.",
  },
  {
    icon: BellRing,
    kicker: "Menos inasistencias",
    title: "De 18% a 7% de horas perdidas",
    description:
      "Los recordatorios automáticos hacen que el cliente llegue.",
    highlight: "18% → 7%",
  },
  {
    icon: Repeat,
    kicker: "Más recurrencia",
    title: "Tu cliente vuelve cuando toca mantención",
    description:
      "Las alertas lo traen de vuelta a tu taller, sin que tengas que perseguirlo.",
  },
  {
    icon: Star,
    kicker: "Reputación visible",
    title: "Te evalúa solo quien retiró su bici",
    description:
      "Tu buen trabajo queda reseñado por clientes reales y atrae a más ciclistas.",
  },
  {
    icon: BadgeDollarSign,
    kicker: "Sin costo de entrada",
    title: "Pagas solo cuando ganas",
    description:
      "Te sumas gratis. El costo aparece cuando icibici ya te generó la venta.",
  },
] as const;

const WORKSHOP_FAQ_ITEMS: AccordionItemData[] = [
  {
    id: "cuanto-cuesta",
    question: "¿Cuánto cuesta?",
    answer:
      "Inscribirte es gratis. Pagas una comisión solo cuando un cliente agenda contigo por icibici.",
  },
  {
    id: "dueno-cliente",
    question: "¿El cliente pasa a ser de icibici?",
    answer:
      "No. Tú sigues siendo el dueño de la relación con tu cliente.",
  },
  {
    id: "instalar-algo",
    question: "¿Tengo que instalar algo?",
    answer: "No. Todo funciona desde el navegador.",
  },
  {
    id: "whatsapp",
    question: "¿Puedo seguir atendiendo por WhatsApp?",
    answer:
      "icibici integra WhatsApp, recibirás notificaciones y podrás aceptar una reserva desde tu teléfono celular.",
  },
  {
    id: "capacidad-reservas",
    question: "¿Y si me llegan más reservas de las que puedo atender?",
    answer:
      "Tú defines cuántas bicis por día, el horario y qué tipo de bicicletas recibes.",
  },
  {
    id: "servicio-extra",
    question:
      "¿Qué pasa si la bici necesita un servicio extra que no estaba en la reserva?",
    answer:
      "Lo agregas desde tu panel con su precio. El cliente recibe la solicitud y decide si lo acepta. Si lo aprueba, lo paga en línea y el servicio queda incluido en el registro final de la bici.",
  },
];

export default function ParaTalleresPage() {
  return (
    <div className="flex min-h-screen flex-col bg-white">
      <Navbar />

      <main className="flex-1">
        {/* Hero */}
        <section className="relative flex min-h-[calc(100svh-4.25rem)] w-full items-center overflow-hidden bg-[#023E8A]">
          <ParallaxMedia
            mode="hero"
            range={["0%", "6%"]}
            className="absolute inset-0"
          >
            <Image
              src="/images/eval-trabajo.jpg"
              alt="Mecánico calibrando la transmisión de una bicicleta en el banco de trabajo"
              fill
              loading="eager"
              sizes="100vw"
              className="object-cover object-center"
            />
          </ParallaxMedia>

          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-r from-[#023E8A]/92 via-[#023E8A]/78 to-black/55"
          />

          <div className="relative z-10 mx-auto w-full max-w-7xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
            <div className="max-w-3xl">
              <MaskedLines
                as="h1"
                inView={false}
                stagger={0.08}
                lines={[
                  "Tu taller funciona.",
                  "Hagamos que venda más.",
                  "Así de ici.",
                ]}
                className="text-balance text-4xl font-extrabold tracking-tight text-white [text-shadow:0_2px_18px_rgba(0,0,0,0.35)] sm:text-5xl lg:text-6xl lg:leading-[1.06]"
              />

              <EditorialFade inView={false} delay={0.18} yOffset={14}>
                <p className="mt-6 max-w-2xl text-pretty text-base font-medium leading-relaxed text-[#CAF0F8] sm:text-lg">
                  Más clientes, menos horas perdidas en WhatsApp y más ventas para tu taller. Te sumas gratis y pagas solo cuando te generamos ventas.
                </p>
              </EditorialFade>

              <EditorialFade inView={false} delay={0.26} yOffset={16}>
                <div className="mt-9 flex flex-wrap items-center gap-3.5">
                  <MagneticButton
                    href="/talleres/inscribir"
                    label="Inscribir mi taller gratis"
                    variant="white"
                    size="lg"
                    rightIcon={
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    }
                    className="px-7"
                  />
                  <MagneticButton
                    href="/ingresar?next=/talleres"
                    label="Ingresar a mi panel"
                    variant="accent"
                    size="lg"
                    leftIcon={<LogIn className="h-4 w-4" aria-hidden="true" />}
                    className="px-6"
                  />
                </div>
              </EditorialFade>

              <EditorialFade inView={false} delay={0.34} yOffset={12}>
                <div className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-medium text-white/90 sm:text-sm">
                  <span className="inline-flex items-center gap-1.5">
                    <ShieldCheck
                      className="h-4 w-4 shrink-0 text-[#90E0EF]"
                      aria-hidden="true"
                    />
                    Tu cliente sigue siendo tuyo.
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <CalendarCheck2
                      className="h-4 w-4 shrink-0 text-[#90E0EF]"
                      aria-hidden="true"
                    />
                    Cupos limitados para talleres fundadores.
                  </span>
                </div>
              </EditorialFade>
            </div>
          </div>
        </section>

        {/* Problema */}
        <section className="bg-white py-20 sm:py-28">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <MaskedLines
              as="h2"
              inView
              lines={[
                "Tu taller funciona,",
                "pero pierde plata sin notarlo.",
              ]}
              className="max-w-2xl text-3xl font-extrabold tracking-tight text-[#023E8A] sm:text-4xl"
            />

            <StaggerGroup
              stagger={0.08}
              className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-3"
            >
              {PAIN_POINTS.map((item) => {
                const Icon = item.icon;
                return (
                  <StaggerItem key={item.title} className="h-full">
                    <SpotlightCard
                      reveal={false}
                      className="flex h-full flex-col justify-between gap-6 rounded-3xl border border-[#ADE8F4]/80 bg-[#F7FBFE] p-7 shadow-[0_12px_32px_rgba(2,62,138,0.06)] sm:p-8"
                    >
                      <div className="space-y-5">
                        <div className="flex items-center justify-between gap-4">
                          <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-[#023E8A] shadow-sm ring-1 ring-[#ADE8F4]/70">
                            <Icon className="h-6 w-6" aria-hidden="true" />
                          </span>
                          <div className="text-right">
                            <p className="font-[family-name:var(--font-display)] text-2xl font-extrabold tracking-tight text-[#0077B6]">
                              {item.metric}
                            </p>
                            <p className="text-[11px] font-semibold text-[#4A5872]">
                              {item.metricLabel}
                            </p>
                          </div>
                        </div>

                        <div className="space-y-2">
                          <h3 className="text-xl font-extrabold leading-snug text-[#023E8A]">
                            {item.title}
                          </h3>
                          <p className="text-sm leading-relaxed text-[#4A5872] sm:text-base">
                            {item.description}
                          </p>
                        </div>
                      </div>
                    </SpotlightCard>
                  </StaggerItem>
                );
              })}
            </StaggerGroup>
          </div>
        </section>

        {/* Cómo funciona */}
        <section className="bg-[#023E8A] py-20 text-white sm:py-28">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl space-y-3">
              <MaskedLines
                as="h2"
                inView
                lines={["Empezar es así de ici"]}
                className="text-3xl font-extrabold tracking-tight text-white sm:text-4xl"
              />
              <EditorialFade delay={0.1}>
                <p className="text-base leading-relaxed text-[#CAF0F8] sm:text-lg">
                  Cómo funciona en 4 pasos, sin instalación y sin costo inicial.
                </p>
              </EditorialFade>
            </div>

            <StaggerGroup
              stagger={0.08}
              className="mt-12 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4"
            >
              {WORKSHOP_STEPS.map((step) => (
                <StaggerItem key={step.number} className="h-full">
                  <SpotlightCard
                    reveal={false}
                    spotlightColor="rgba(144, 224, 239, 0.45)"
                    className="flex h-full flex-col justify-between gap-6 rounded-3xl border border-white/15 bg-white/10 p-7 backdrop-blur-sm"
                  >
                    <div className="space-y-4">
                      <span className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-[#00B4D8]/20 font-[family-name:var(--font-display)] text-sm font-extrabold tracking-wider text-[#90E0EF] ring-1 ring-[#90E0EF]/30">
                        {step.number}
                      </span>
                      <h3 className="text-xl font-extrabold leading-snug text-white">
                        {step.title}
                      </h3>
                      <p className="text-sm leading-relaxed text-[#CAF0F8]">
                        {step.description}
                      </p>
                    </div>
                  </SpotlightCard>
                </StaggerItem>
              ))}
            </StaggerGroup>
          </div>
        </section>

        {/* Beneficios */}
        <section className="bg-white py-20 sm:py-28">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <MaskedLines
              as="h2"
              inView
              lines={["Lo que icibici le da a tu taller"]}
              className="max-w-2xl text-3xl font-extrabold tracking-tight text-[#023E8A] sm:text-4xl"
            />

            <div className="mt-12 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {WORKSHOP_BENEFITS.map((benefit, index) => {
                const Icon = benefit.icon;
                return (
                  <SpotlightCard
                    key={benefit.kicker}
                    delay={index * 0.06}
                    className="flex h-full flex-col gap-4 rounded-3xl border border-[#ADE8F4]/80 bg-[#F7FBFE] p-7 shadow-[0_12px_32px_rgba(2,62,138,0.05)]"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <span className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-[#CAF0F8] text-[#023E8A]">
                        <Icon className="h-5 w-5" aria-hidden="true" />
                      </span>
                      {"highlight" in benefit && benefit.highlight ? (
                        <span className="rounded-full bg-[#023E8A] px-3 py-1 text-xs font-extrabold tracking-wide text-white">
                          {benefit.highlight}
                        </span>
                      ) : null}
                    </div>

                    <div className="space-y-2">
                      <p className="text-xs font-bold uppercase tracking-widest text-[#0077B6]">
                        {benefit.kicker}
                      </p>
                      <h3 className="text-xl font-extrabold leading-snug text-[#023E8A]">
                        {benefit.title}
                      </h3>
                      <p className="text-sm leading-relaxed text-[#4A5872]">
                        {benefit.description}
                      </p>
                    </div>
                  </SpotlightCard>
                );
              })}
            </div>
          </div>
        </section>

        {/* FAQ Talleres */}
        <section
          id="preguntas-frecuentes-talleres"
          className="bg-[#F7FBFE] py-20 sm:py-28"
        >
          <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
            <div className="mb-10 space-y-3 text-center">
              <MaskedLines
                as="h2"
                inView
                lines={["Preguntas frecuentes"]}
                className="text-3xl font-extrabold tracking-tight text-[#023E8A] sm:text-4xl"
              />
              <EditorialFade delay={0.1}>
                <p className="text-sm leading-relaxed text-[#4A5872] sm:text-base">
                  Todo lo que necesitas saber antes de sumar tu taller.
                </p>
              </EditorialFade>
            </div>

            <Accordion
              items={WORKSHOP_FAQ_ITEMS}
              defaultOpenId="cuanto-cuesta"
            />
          </div>
        </section>

        {/* Cierre / CTA final */}
        <section className="bg-white py-16 sm:py-24">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="relative overflow-hidden rounded-3xl bg-[#023E8A] px-8 py-14 text-white sm:px-14 sm:py-20">
              <ParallaxMedia
                mode="section"
                range={["-5%", "5%"]}
                className="absolute inset-0"
              >
                <Image
                  src="/images/eval-puntualidad.jpg"
                  alt="Ciclista retirando su bicicleta lista frente a un taller asociado"
                  fill
                  sizes="100vw"
                  className="object-cover object-[center_35%] opacity-30"
                />
              </ParallaxMedia>
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-r from-[#023E8A]/95 via-[#023E8A]/85 to-[#023E8A]/55"
              />

              <div className="relative z-10 flex flex-col items-start justify-between gap-8 lg:flex-row lg:items-center">
                <div className="max-w-xl space-y-3">
                  <MaskedLines
                    as="h2"
                    inView
                    lines={["Suma tu taller gratis", "y recibe más ventas"]}
                    className="text-3xl font-extrabold tracking-tight text-white sm:text-4xl"
                  />
                  <EditorialFade delay={0.1}>
                    <p className="text-base leading-relaxed text-[#CAF0F8]">
                      Tu cliente sigue siendo tuyo. Cupos limitados para talleres fundadores.
                    </p>
                  </EditorialFade>
                </div>

                <div className="flex shrink-0 flex-col gap-3 sm:flex-row sm:items-center">
                  <MagneticButton
                    href="/talleres/inscribir"
                    label="Inscribir mi taller gratis"
                    variant="white"
                    size="lg"
                    rightIcon={
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    }
                    className="px-7"
                  />
                  <MagneticButton
                    href="/ingresar?next=/talleres"
                    label="Ingresar a mi panel"
                    variant="accent"
                    size="lg"
                    leftIcon={<LogIn className="h-4 w-4" aria-hidden="true" />}
                    className="px-6"
                  />
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
