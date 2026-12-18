import Image from "next/image";
import Link from "next/link";
import { ArrowRight, MapPin, Star } from "lucide-react";
import { formatClp } from "@/lib/catalog";
import { MagneticButton } from "@/components/motion/MagneticButton";
import { EditorialFade, MaskedLines } from "@/components/motion/MaskedReveal";
import { SpotlightCard } from "@/components/motion/SpotlightCard";

interface FeaturedWorkshopItem {
  slug: string;
  name: string;
  commune: string;
  specialty: string;
  photo: string;
  photoAlt: string;
  rating: number;
  reviewCount: number;
  maintenancePriceClp: number;
  tags: string[];
}

const FEATURED_WORKSHOPS: FeaturedWorkshopItem[] = [
  {
    slug: "taller-los-leones",
    name: "Taller Los Leones",
    commune: "Providencia",
    specialty: "Especialistas en ruta, gravel, urbanas y transmisión electrónica.",
    photo: "/images/eval-puntualidad.jpg",
    photoAlt: "Fachada luminosa de Taller Los Leones en Providencia",
    rating: 4.9,
    reviewCount: 42,
    maintenancePriceClp: 49900,
    tags: ["Ruta", "Gravel", "Eléctrica"],
  },
  {
    slug: "taller-cordillera-bikes",
    name: "Taller Cordillera Bikes",
    commune: "Las Condes",
    specialty: "Servicio integral de alto rendimiento, Di2 / AXS y suspensiones.",
    photo: "/images/eval-trabajo.jpg",
    photoAlt: "Mecánico calibrando transmisión en Taller Cordillera Bikes",
    rating: 4.9,
    reviewCount: 56,
    maintenancePriceClp: 54900,
    tags: ["Ruta", "MTB", "Triatlón"],
  },
  {
    slug: "vitacura-velo-service",
    name: "Vitacura Velo Service",
    commune: "Vitacura",
    specialty: "Taller boutique en calibración electrónica, purga hidráulica y precisión.",
    photo: "/images/eval-confianza.jpg",
    photoAlt: "Centrado de rueda de precisión en Vitacura Velo Service",
    rating: 4.9,
    reviewCount: 38,
    maintenancePriceClp: 56900,
    tags: ["Ruta", "Triatlón", "Gravel"],
  },
  {
    slug: "ciclo-nunoa-pro",
    name: "Ciclo Ñuñoa Pro",
    commune: "Ñuñoa",
    specialty: "Taller de barrio para urbanas, MTB y gravel con entregas en el día.",
    photo: "/images/eval-respuesta.jpg",
    photoAlt: "Atención técnica en banco de taller en Ciclo Ñuñoa Pro",
    rating: 4.8,
    reviewCount: 31,
    maintenancePriceClp: 42900,
    tags: ["Urbana", "MTB", "Gravel"],
  },
];

export function FeaturedWorkshopsSection() {
  return (
    <section
      id="talleres-destacados"
      className="bg-[#F7FBFE] py-20 sm:py-28"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div className="max-w-2xl space-y-2">
            <MaskedLines
              as="h2"
              inView
              lines={["Talleres destacados"]}
              className="text-[2.5rem] font-extrabold leading-[1.08] tracking-tight text-[#023E8A] sm:text-5xl lg:text-[3.5rem] lg:leading-[1.06]"
            />
            <EditorialFade delay={0.1}>
              <p className="text-sm leading-relaxed text-[#4A5872] sm:text-base">
                Talleres aprobados con tarifas fijas IVA incluido, especialidad técnica y retiro validado con código QR.
              </p>
            </EditorialFade>
          </div>

          <MagneticButton
            href="/buscar"
            label="Ver todos los talleres"
            variant="primary"
            size="md"
            rightIcon={<ArrowRight className="h-4 w-4" aria-hidden="true" />}
          />
        </div>

        <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {FEATURED_WORKSHOPS.map((workshop, index) => (
            <SpotlightCard
              key={workshop.slug}
              delay={index * 0.07}
              className="flex h-full flex-col overflow-hidden rounded-3xl border border-[#ADE8F4]/80 bg-white shadow-[0_12px_32px_rgba(2,62,138,0.06)]"
            >
              <div className="relative aspect-[4/3] w-full shrink-0 overflow-hidden bg-[#CAF0F8]">
                <Image
                  src={workshop.photo}
                  alt={workshop.photoAlt}
                  fill
                  sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                  className="object-cover"
                />
                <span className="absolute left-3 top-3 rounded-full bg-[#023E8A]/90 px-2.5 py-1 text-[11px] font-bold text-white backdrop-blur-sm">
                  Destacado
                </span>
                <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full bg-white/95 px-2.5 py-1 text-xs font-bold text-[#023E8A] shadow-sm backdrop-blur-sm">
                  <Star
                    className="h-3.5 w-3.5 fill-[#0077B6] text-[#0077B6]"
                    aria-hidden="true"
                  />
                  {workshop.rating.toFixed(1)} ({workshop.reviewCount})
                </span>
              </div>

              <div className="flex flex-1 flex-col justify-between gap-4 p-5">
                <div className="space-y-2.5">
                  <h3 className="text-lg font-extrabold leading-snug text-[#023E8A]">
                    {workshop.name}
                  </h3>
                  <p className="flex items-center gap-1.5 text-xs font-medium text-[#4A5872]">
                    <MapPin
                      className="h-3.5 w-3.5 shrink-0 text-[#0077B6]"
                      aria-hidden="true"
                    />
                    <span>{workshop.commune}</span>
                  </p>
                  <p className="text-xs leading-relaxed text-[#4A5872]">
                    {workshop.specialty}
                  </p>
                  <div className="flex flex-wrap gap-1.5 pt-0.5">
                    {workshop.tags.map((tag) => (
                      <span
                        key={tag}
                        className="rounded-full border border-[#ADE8F4]/80 bg-[#F7FBFE] px-2.5 py-0.5 text-[11px] font-semibold text-[#023E8A]"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="flex items-end justify-between gap-3 border-t border-[#E6EFF6] pt-4">
                  <div>
                    <p className="text-[11px] font-semibold text-[#4A5872]">
                      Mantención desde
                    </p>
                    <p className="font-[family-name:var(--font-display)] text-lg font-extrabold text-[#023E8A]">
                      {formatClp(workshop.maintenancePriceClp)}
                    </p>
                  </div>

                  <Link
                    href={`/reservar/${workshop.slug}?servicio=mantencion-general`}
                    className="inline-flex items-center gap-1 rounded-full bg-[#CAF0F8]/70 px-3.5 py-2 text-xs font-bold text-[#023E8A] transition-colors hover:bg-[#023E8A] hover:text-white"
                  >
                    Agendar
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </div>
              </div>
            </SpotlightCard>
          ))}
        </div>
      </div>
    </section>
  );
}
