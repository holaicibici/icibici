import {
  BadgeDollarSign,
  BellRing,
  CalendarCheck2,
  ClipboardList,
  Star,
} from "lucide-react";
import { EditorialFade, MaskedLines } from "@/components/motion/MaskedReveal";
import { BenefitFlipCard } from "@/components/home/BenefitFlipCard";

const CYCLIST_BENEFITS = [
  {
    icon: BellRing,
    title: "Mantenimiento preventivo",
    subtitle: "Te avisamos antes de que tu bici falle",
    description:
      "Cada vez que tu bici pasa por el taller, el mecánico revisa pieza por pieza. Nosotros llevamos la cuenta y te avisamos cuando toca cambiar la cadena, las pastillas o lo que venga, antes de que te deje botado en plena salida.",
  },
  {
    icon: BadgeDollarSign,
    title: "Tarifa fija",
    subtitle: "El precio que ves es el que pagas",
    description:
      'Cada servicio tiene precio fijo, sin "desde" ni letra chica. Si el taller encuentra algo más, te pregunta antes de tocar tu bici.',
  },
  {
    icon: CalendarCheck2,
    title: "Reserva rápida",
    subtitle: "Agenda en dos minutos, sin chatear toda la tarde",
    description:
      'Eliges taller, servicio y hora, el taller te confirma y listo. Te ahorras el "¿tiene hora el jueves?" por WhatsApp.',
  },
  {
    icon: Star,
    title: "Reseñas verificadas",
    subtitle: "Talleres con notas de verdad",
    description:
      "Solo califica quien retiró su bici. Se evalúan cinco cosas que importan, como la puntualidad, el trabajo bien hecho y el trato, en vez de una estrella puesta al voleo.",
  },
  {
    icon: ClipboardList,
    title: "Historial completo",
    subtitle: "La hoja de vida de tu bici",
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
          lines={["Lo que icibici hace por ti"]}
          className="max-w-4xl text-[2.5rem] font-extrabold leading-[1.08] tracking-tight text-[#023E8A] sm:text-5xl lg:text-[3.5rem] lg:leading-[1.06]"
        />
        <EditorialFade delay={0.1}>
          <p className="mt-2 font-[family-name:var(--font-display)] text-2xl font-bold tracking-tight text-[#00B4D8] sm:text-3xl lg:text-[2rem]">
            (y por tu bici)
          </p>
        </EditorialFade>

        <div className="mt-12 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {CYCLIST_BENEFITS.map((benefit, index) => {
            const Icon = benefit.icon;
            return (
              <BenefitFlipCard
                key={benefit.title}
                delay={index * 0.06}
                frontIcon={
                  <Icon className="h-11 w-11 stroke-[1.6]" aria-hidden="true" />
                }
                backIcon={
                  <Icon className="h-5 w-5 stroke-[1.8]" aria-hidden="true" />
                }
                title={benefit.title}
                subtitle={benefit.subtitle}
                description={benefit.description}
              />
            );
          })}
        </div>
      </div>
    </section>
  );
}
