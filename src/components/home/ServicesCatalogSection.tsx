import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { SERVICE_GROUPS } from "@/lib/catalog";
import { CurtainMedia } from "@/components/motion/CurtainMedia";
import { MagneticButton } from "@/components/motion/MagneticButton";
import { EditorialFade, MaskedLines } from "@/components/motion/MaskedReveal";
import { SpotlightCard } from "@/components/motion/SpotlightCard";

const CATEGORY_IMAGES: Record<string, { src: string; alt: string }> = {
  mantencion: {
    src: "/images/eval-respuesta.jpg",
    alt: "Mecánico revisando una bicicleta en taller",
  },
  frenos: {
    src: "/images/eval-confianza.jpg",
    alt: "Ajuste de freno de disco y rueda en taller",
  },
  transmision: {
    src: "/images/eval-trabajo.jpg",
    alt: "Calibración de transmisión y cadena de bicicleta",
  },
  "ruedas-y-neumaticos": {
    src: "/images/man-cyclist.jpg",
    alt: "Ciclistas de ruta rodando en carretera",
  },
  suspension: {
    src: "/images/athlete-cycling.jpg",
    alt: "Ciclistas entrenando en ruta de montaña",
  },
};

export function ServicesCatalogSection() {
  return (
    <section id="servicios" className="border-y border-[#E6EFF6] bg-[#F7FBFE] py-20 sm:py-28">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div className="max-w-xl space-y-2">
            <MaskedLines
              as="h2"
              inView
              lines={["Catálogo de servicios"]}
              className="text-3xl font-extrabold tracking-tight text-[#023E8A] sm:text-4xl"
            />
            <EditorialFade delay={0.1}>
              <p className="text-base text-[#4A5872]">
                Tarifas comparables con IVA incluido en todos los talleres.
              </p>
            </EditorialFade>
          </div>

          <MagneticButton
            href="/buscar"
            label="Buscar en mi comuna"
            rightIcon={<ArrowRight className="h-4 w-4" aria-hidden="true" />}
            variant="primary"
            size="lg"
            className="shrink-0"
          />
        </div>

        <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {SERVICE_GROUPS.map((group, idx) => {
            const media = CATEGORY_IMAGES[group.slug] ?? {
              src: "/images/eval-trabajo.jpg",
              alt: group.category,
            };

            return (
              <SpotlightCard
                key={group.slug}
                delay={idx * 0.06}
                className="flex flex-col overflow-hidden rounded-3xl border border-[#E6EFF6] bg-white transition-shadow duration-200 hover:shadow-[0_14px_34px_rgba(2,62,138,0.08)]"
              >
                <CurtainMedia
                  radius="0px"
                  delay={idx * 0.05}
                  className="aspect-[16/10] w-full bg-[#CAF0F8]"
                >
                  <Image
                    src={media.src}
                    alt={media.alt}
                    fill
                    sizes="(max-width: 768px) 100vw, (max-width: 1024px) 50vw, 33vw"
                    className="object-cover"
                  />
                </CurtainMedia>

                <div className="flex flex-1 flex-col p-6">
                  <h3 className="text-xl font-bold text-[#023E8A]">{group.category}</h3>

                  <ul className="mt-4 space-y-1.5">
                    {group.services.map((service) => (
                      <li key={service.slug}>
                        <Link
                          href={`/buscar?servicio=${service.slug}`}
                          className="group/link flex items-center justify-between gap-3 rounded-xl px-3 py-2.5 transition-colors duration-200 hover:bg-[#F7FBFE]"
                        >
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-[#0B132B] group-hover/link:text-[#023E8A]">
                              {service.label}
                            </p>
                            <p className="text-xs text-[#4A5872]">
                              {service.estimatedDeliveryDefault}
                            </p>
                          </div>
                          <ArrowRight
                            className="h-4 w-4 shrink-0 text-[#0077B6] transition-transform duration-200 group-hover/link:translate-x-1"
                            aria-hidden="true"
                          />
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              </SpotlightCard>
            );
          })}
        </div>
      </div>
    </section>
  );
}
