import Image from "next/image";
import { ShieldCheck } from "lucide-react";
import { EditorialFade, MaskedLines } from "@/components/motion/MaskedReveal";
import { SpotlightCard } from "@/components/motion/SpotlightCard";
import { cn } from "@/lib/utils";

interface StepItem {
  id: string;
  number: string;
  title: string;
  description: string;
  image: string;
  imageAlt: string;
  objectPosition: string;
}

const STEPS: StepItem[] = [
  {
    id: "paso-1",
    number: "01",
    title: "Compara",
    description:
      "Elige servicio, comuna y tipo de bici. Te mostramos cuáles son los talleres compatibles, con tarifa y evaluación de otros ciclistas.",
    image: "/images/woman-cyclist.jpg",
    imageAlt: "Mujer ciclista sonriendo junto a su bicicleta en un día soleado",
    objectPosition: "object-[center_20%]",
  },
  {
    id: "paso-2",
    number: "02",
    title: "Reserva y paga en línea",
    description:
      "El taller confirma tu hora. Reagenda o cancela gratis hasta 24 horas antes.",
    image: "/images/man-cyclist.jpg",
    imageAlt: "Ciclistas rodando en ruta bajo cielo despejado",
    objectPosition: "object-center",
  },
  {
    id: "paso-3",
    number: "03",
    title: "El mecánico revisa cada pieza",
    description:
      "Al terminar el servicio, el estado de cadena, frenos, transmisión y demás componentes queda guardado en la ficha de tu bici.",
    image: "/images/young-cyclists.jpg",
    imageAlt: "Jóvenes ciclistas pedaleando juntos y sonriendo",
    objectPosition: "object-[center_62%]",
  },
  {
    id: "paso-4",
    number: "04",
    title: "Retírala y sal a rodar",
    description:
      "Recibes el código por WhatsApp o correo. Al retirar, puedes calificar al taller, y tu bici queda al día con su historial completo.",
    image: "/images/athlete-cycling.jpg",
    imageAlt: "Ciclistas deportistas conversando junto a sus bicicletas de ruta",
    objectPosition: "object-center",
  },
];

export function HowItWorksSection() {
  return (
    <section
      id="como-funciona"
      className="bg-white py-20 text-[#0B132B] sm:py-28"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <MaskedLines
          as="h2"
          inView
          lines={["4 pasos. Así de ICI."]}
          className="max-w-xl text-3xl font-extrabold tracking-tight text-[#023E8A] sm:text-4xl"
        />

        <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map((step, index) => (
            <SpotlightCard
              key={step.id}
              delay={index * 0.07}
              className="flex h-full flex-col overflow-hidden rounded-3xl border border-[#ADE8F4]/70 bg-[#F7FBFE] text-[#0B132B] shadow-[0_12px_32px_rgba(2,62,138,0.08)]"
            >
              <div className="relative aspect-[4/3] w-full shrink-0 overflow-hidden bg-[#CAF0F8]">
                <Image
                  src={step.image}
                  alt={step.imageAlt}
                  fill
                  sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                  className={cn("object-cover", step.objectPosition)}
                />
              </div>

              <div className="flex flex-1 flex-col gap-3 p-6">
                <span className="inline-flex w-fit items-center rounded-full bg-[#CAF0F8] px-3 py-1 text-xs font-bold uppercase tracking-widest text-[#0077B6]">
                  Paso {step.number}
                </span>
                <h3 className="text-xl font-extrabold leading-snug tracking-tight text-[#023E8A]">
                  {step.title}
                </h3>
                <p className="text-sm leading-relaxed text-[#4A5872]">
                  {step.description}
                </p>
              </div>
            </SpotlightCard>
          ))}
        </div>

        <EditorialFade delay={0.12} className="mt-8">
          <div className="flex flex-col gap-3 rounded-2xl border border-[#ADE8F4] bg-[#F7FBFE] px-6 py-5 sm:flex-row sm:items-start sm:gap-4 sm:px-7 sm:py-6">
            <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#CAF0F8] text-[#023E8A]">
              <ShieldCheck className="h-5 w-5" aria-hidden="true" />
            </span>
            <div className="space-y-1">
              <h3 className="text-base font-extrabold text-[#023E8A] sm:text-lg">
                ¿Me pueden cobrar algo que no reservé?
              </h3>
              <p className="text-sm leading-relaxed text-[#4A5872] sm:text-base">
                No sin tu aprobación. Si el mecánico encuentra algo más que reparar, te envía el servicio con su precio y tú decides si lo aceptas. Solo pagas lo que apruebas.
              </p>
            </div>
          </div>
        </EditorialFade>
      </div>
    </section>
  );
}
