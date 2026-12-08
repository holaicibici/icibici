import { EVALUATION_DIMENSIONS } from "@/lib/catalog";
import { EditorialFade, MaskedLines } from "@/components/motion/MaskedReveal";
import { PhotoRevealCard } from "@/components/motion/SpotlightCard";

const DIMENSION_IMAGES: Record<string, { src: string; alt: string }> = {
  punctuality: {
    src: "/images/eval-puntualidad.jpg",
    alt: "Ciclista retirando su bicicleta a tiempo en el taller",
  },
  response_time: {
    src: "/images/eval-respuesta.jpg",
    alt: "Mecánico conversando con un ciclista sobre su bicicleta",
  },
  work_quality: {
    src: "/images/eval-trabajo.jpg",
    alt: "Ajuste de transmisión y cadena de bicicleta en taller",
  },
  kindness: {
    src: "/images/eval-amabilidad.jpg",
    alt: "Ciclistas sonriendo fuera de un taller de bicicletas",
  },
  trust: {
    src: "/images/eval-confianza.jpg",
    alt: "Mecánico experto centrando una rueda de bicicleta",
  },
};

export function VerifiedRatingsSection() {
  return (
    <section className="bg-white py-20 sm:py-28">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <MaskedLines
            as="h2"
            inView
            lines={["Evaluaciones verificadas", "tras cada retiro"]}
            className="max-w-xl text-3xl font-extrabold tracking-tight text-[#023E8A] sm:text-4xl"
          />
          <EditorialFade delay={0.1}>
            <p className="max-w-md text-sm leading-relaxed text-[#4A5872] sm:text-base">
              Solo califica quien retiró con código QR. Cada taller se evalúa del 1 al 5 en cinco criterios.
            </p>
          </EditorialFade>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {EVALUATION_DIMENSIONS.map((dim, idx) => {
            const media = DIMENSION_IMAGES[dim.key] ?? {
              src: "/images/eval-trabajo.jpg",
              alt: dim.label,
            };

            return (
              <PhotoRevealCard
                key={dim.key}
                imageSrc={media.src}
                imageAlt={media.alt}
                sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 20vw"
                scrimClassName="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-black/20"
                spotlightColor="rgba(144, 224, 239, 0.5)"
                delay={idx * 0.06}
                className="flex min-h-[320px] flex-col justify-between rounded-3xl bg-[#023E8A] p-5 text-white"
              >
                <span className="relative z-10 text-xs font-bold tracking-widest text-white/85">
                  0{idx + 1}
                </span>

                <div className="relative z-10 space-y-1.5">
                  <h3 className="text-lg font-bold leading-snug text-white">
                    {dim.label}
                  </h3>
                  <p className="text-xs leading-relaxed text-white/85">
                    {dim.description}
                  </p>
                </div>
              </PhotoRevealCard>
            );
          })}
        </div>
      </div>
    </section>
  );
}
