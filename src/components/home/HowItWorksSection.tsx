import Image from "next/image";
import { MaskedLines } from "@/components/motion/MaskedReveal";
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
    title: "Filtra según tu bicicleta",
    description:
      "Elige servicio, comuna y tipo de bicicleta. Verás solo talleres compatibles.",
    image: "/images/woman-cyclist.jpg",
    imageAlt: "Mujer ciclista sonriendo junto a su bicicleta en un día soleado",
    objectPosition: "object-[center_20%]",
  },
  {
    id: "paso-2",
    number: "02",
    title: "Compara tarifa fija y horario",
    description:
      "Revisa precios con IVA incluido, plazo estimado y bloques disponibles.",
    image: "/images/man-cyclist.jpg",
    imageAlt: "Ciclistas rodando en ruta bajo cielo despejado",
    objectPosition: "object-center",
  },
  {
    id: "paso-3",
    number: "03",
    title: "Reserva y paga en línea",
    description:
      "Hora confirmada al instante. Reagenda o cancela gratis hasta 24 horas antes.",
    image: "/images/young-cyclists.jpg",
    imageAlt: "Jóvenes ciclistas pedaleando juntos y sonriendo",
    objectPosition: "object-[center_62%]",
  },
  {
    id: "paso-4",
    number: "04",
    title: "Retira con código QR",
    description:
      "Valida la entrega con tu QR, recibe el informe de piezas y evalúa al taller.",
    image: "/images/athlete-cycling.jpg",
    imageAlt: "Ciclistas deportistas conversando junto a sus bicicletas de ruta",
    objectPosition: "object-center",
  },
];

export function HowItWorksSection() {
  return (
    <section
      id="como-funciona"
      className="border-b border-[#E6EFF6] bg-white py-20 text-[#0B132B] sm:py-28"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <MaskedLines
          as="h2"
          inView
          lines={["Cómo funciona en 4 pasos"]}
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
      </div>
    </section>
  );
}
