import {
  BadgeDollarSign,
  BellRing,
  CalendarCheck2,
  ClipboardList,
  Star,
} from "lucide-react";
import { MaskedLines } from "@/components/motion/MaskedReveal";
import { SpotlightCard } from "@/components/motion/SpotlightCard";

const CYCLIST_BENEFITS = [
  {
    icon: BellRing,
    kicker: "Mantenimiento preventivo",
    title: "Te avisamos antes de que tu bici falle",
    description:
      "Cada vez que tu bici pasa por el taller, el mecánico revisa pieza por pieza. Nosotros llevamos la cuenta y te avisamos cuando toca cambiar la cadena, las pastillas o lo que venga, antes de que te deje botado en plena salida.",
  },
  {
    icon: BadgeDollarSign,
    kicker: "Tarifa fija",
    title: "El precio que ves es el que pagas",
    description:
      'Cada servicio tiene precio fijo, sin "desde" ni letra chica. Si el taller encuentra algo más, te pregunta antes de tocar tu bici.',
  },
  {
    icon: CalendarCheck2,
    kicker: "Reserva rápida",
    title: "Agenda en dos minutos, sin chatear toda la tarde",
    description:
      'Eliges taller, servicio y hora, el taller te confirma y listo. Te ahorras el "¿tiene hora el jueves?" por WhatsApp.',
  },
  {
    icon: Star,
    kicker: "Reseñas verificadas",
    title: "Talleres con notas de verdad",
    description:
      "Solo califica quien retiró su bici. Se evalúan cinco cosas que importan, como la puntualidad, el trabajo bien hecho y el trato, en vez de una estrella puesta al voleo.",
  },
  {
    icon: ClipboardList,
    kicker: "Historial completo",
    title: "La hoja de vida de tu bici",
    description:
      "Todo lo que se le ha hecho queda en un solo lugar: para ti, para tu mecánico y para el día que la quieras vender.",
  },
] as const;

export function BenefitsBentoSection() {
  return (
    <section className="bg-white py-20 sm:py-28">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <MaskedLines
          as="h2"
          inView
          lines={["Lo que icibici hace por ti", "(y por tu bici)"]}
          className="max-w-3xl text-4xl font-extrabold tracking-tight text-[#023E8A] sm:text-5xl"
        />

        <div className="mt-12 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {CYCLIST_BENEFITS.map((benefit, index) => {
            const Icon = benefit.icon;
            return (
              <SpotlightCard
                key={benefit.kicker}
                delay={index * 0.06}
                className="flex h-full flex-col gap-4 rounded-3xl border border-[#ADE8F4]/80 bg-[#F7FBFE] p-7 shadow-[0_12px_32px_rgba(2,62,138,0.05)]"
              >
                <span className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-[#CAF0F8] text-[#023E8A]">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>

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
  );
}
