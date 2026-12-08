import Image from "next/image";
import { CurtainMedia } from "@/components/motion/CurtainMedia";
import {
  MaskedLines,
  StaggerGroup,
  StaggerItem,
} from "@/components/motion/MaskedReveal";
import { PhotoRevealCard, SpotlightCard } from "@/components/motion/SpotlightCard";

export function BenefitsBentoSection() {
  return (
    <section className="bg-white py-20 sm:py-28">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <MaskedLines
          as="h2"
          inView
          lines={["Precios claros y control en", "cada mantención"]}
          className="max-w-2xl text-3xl font-extrabold tracking-tight text-[#023E8A] sm:text-4xl"
        />

        <div className="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Card 1: Compatible workshops + large photography */}
          <SpotlightCard className="grid grid-cols-1 overflow-hidden rounded-3xl bg-[#F7FBFE] md:grid-cols-12 lg:col-span-7">
            <div className="flex flex-col justify-between gap-6 p-7 sm:p-9 md:col-span-6">
              <div className="space-y-3">
                <h3 className="text-2xl font-bold leading-snug text-[#023E8A]">
                  Talleres compatibles con tu bicicleta
                </h3>
                <p className="text-sm leading-relaxed text-[#4A5872]">
                  Urbana, ruta, gravel, MTB, eléctrica o triatlón. Si no sabes los componentes, marca &ldquo;No sé&rdquo; y el mecánico completa tu ficha.
                </p>
              </div>
              <p className="text-xs font-semibold text-[#0077B6]">
                6 tipos de bicicleta
              </p>
            </div>
            <CurtainMedia
              radius="0px"
              className="min-h-[260px] md:col-span-6"
            >
              <Image
                src="/images/family-cycling.jpg"
                alt="Familia paseando en bicicleta por un parque"
                fill
                sizes="(max-width: 768px) 100vw, 30vw"
                className="object-cover"
              />
            </CurtainMedia>
          </SpotlightCard>

          {/* Card 2: Full-bleed photo card — Fixed rates */}
          <PhotoRevealCard
            imageSrc="/images/eval-trabajo.jpg"
            imageAlt="Ajuste de transmisión y frenos en taller de bicicletas"
            sizes="(max-width: 1024px) 100vw, 42vw"
            scrimClassName="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent"
            delay={0.06}
            className="flex min-h-[300px] flex-col justify-end rounded-3xl lg:col-span-5"
          >
            <div className="relative z-10 p-7 sm:p-8 text-white">
              <h3 className="text-2xl font-bold leading-snug">
                Tarifas fijas con IVA incluido
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-white/90">
                Precio final visible antes de reservar. Cualquier adicional requiere tu aprobación.
              </p>
            </div>
          </PhotoRevealCard>

          {/* Card 3: Full-bleed photo card — QR delivery */}
          <PhotoRevealCard
            imageSrc="/images/eval-puntualidad.jpg"
            imageAlt="Ciclista retirando su bicicleta lista en el taller"
            sizes="(max-width: 1024px) 100vw, 42vw"
            scrimClassName="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent"
            delay={0.08}
            className="flex min-h-[300px] flex-col justify-end rounded-3xl lg:col-span-5"
          >
            <div className="relative z-10 p-7 sm:p-8 text-white">
              <h3 className="text-2xl font-bold leading-snug">
                Retiro validado con código QR
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-white/90">
                Un código único respalda la entrega, actualiza tu historial y habilita tu evaluación.
              </p>
            </div>
          </PhotoRevealCard>

          {/* Card 4: Component status in #023E8A */}
          <SpotlightCard
            spotlightColor="rgba(144, 224, 239, 0.5)"
            delay={0.12}
            className="grid grid-cols-1 gap-6 rounded-3xl bg-[#023E8A] p-7 text-white sm:p-9 md:grid-cols-12 md:items-center lg:col-span-7"
          >
            <div className="space-y-3 md:col-span-7">
              <h3 className="text-2xl font-bold leading-snug text-white">
                Informe de piezas en tu perfil
              </h3>
              <p className="text-sm leading-relaxed text-[#CAF0F8]">
                Tras cada visita, el mecánico registra el estado de las piezas clave para que sepas qué revisar después.
              </p>
            </div>

            <StaggerGroup
              stagger={0.08}
              className="space-y-2 rounded-2xl border border-white/15 bg-white/10 p-4 text-xs backdrop-blur-sm md:col-span-5"
            >
              <StaggerItem className="flex items-center justify-between rounded-xl bg-white/10 px-3 py-2.5">
                <span className="font-medium text-white">Cadena</span>
                <span className="font-semibold text-emerald-300">Bien</span>
              </StaggerItem>
              <StaggerItem className="flex items-center justify-between rounded-xl bg-white/10 px-3 py-2.5">
                <span className="font-medium text-white">Pastillas</span>
                <span className="font-semibold text-amber-300">Revisar pronto</span>
              </StaggerItem>
              <StaggerItem className="flex items-center justify-between rounded-xl bg-white/10 px-3 py-2.5">
                <span className="font-medium text-white">Neumático</span>
                <span className="font-semibold text-rose-300">Cambiar ahora</span>
              </StaggerItem>
            </StaggerGroup>
          </SpotlightCard>
        </div>
      </div>
    </section>
  );
}
