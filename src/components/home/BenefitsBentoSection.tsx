import { CalendarCheck2, ClipboardList } from "lucide-react";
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
          lines={["Lo que icibici hace por ti", "(y por tu bici)"]}
          className="max-w-2xl text-3xl font-extrabold tracking-tight text-[#023E8A] sm:text-4xl"
        />

        <div className="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* 1. Te avisamos antes de que tu bici falle */}
          <SpotlightCard
            spotlightColor="rgba(144, 224, 239, 0.5)"
            className="grid grid-cols-1 gap-6 rounded-3xl bg-[#023E8A] p-7 text-white sm:p-9 md:grid-cols-12 md:items-center lg:col-span-7"
          >
            <div className="space-y-3 md:col-span-7">
              <h3 className="text-2xl font-bold leading-snug text-white">
                Te avisamos antes de que tu bici falle
              </h3>
              <p className="text-sm leading-relaxed text-[#CAF0F8]">
                Cada vez que tu bici pasa por el taller, el mecánico revisa pieza por pieza. Nosotros llevamos la cuenta y te avisamos cuando toca cambiar la cadena, las pastillas o lo que venga, antes de que te deje botado en plena salida.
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

          {/* 2. El precio que ves es el que pagas */}
          <PhotoRevealCard
            imageSrc="/images/eval-trabajo.jpg"
            imageAlt="Ajuste de transmisión y frenos en taller de bicicletas"
            sizes="(max-width: 1024px) 100vw, 42vw"
            scrimClassName="absolute inset-0 bg-gradient-to-t from-black/85 via-black/35 to-transparent"
            delay={0.06}
            className="flex min-h-[300px] flex-col justify-end rounded-3xl lg:col-span-5"
          >
            <div className="relative z-10 p-7 text-white sm:p-8">
              <h3 className="text-2xl font-bold leading-snug">
                El precio que ves es el que pagas
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-white/90">
                Cada servicio tiene precio fijo, sin &ldquo;desde&rdquo; ni letra chica. Si el taller encuentra algo más, te pregunta antes de tocar tu bici.
              </p>
            </div>
          </PhotoRevealCard>

          {/* 3. Agenda en dos minutos, sin chatear toda la tarde */}
          <SpotlightCard
            delay={0.08}
            className="flex h-full flex-col justify-between gap-5 rounded-3xl border border-[#ADE8F4]/80 bg-[#F7FBFE] p-7 sm:p-8 lg:col-span-4"
          >
            <span className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-[#CAF0F8] text-[#023E8A]">
              <CalendarCheck2 className="h-5 w-5" aria-hidden="true" />
            </span>
            <div className="space-y-2.5">
              <h3 className="text-xl font-bold leading-snug text-[#023E8A]">
                Agenda en dos minutos, sin chatear toda la tarde
              </h3>
              <p className="text-sm leading-relaxed text-[#4A5872]">
                Eliges taller, servicio y hora, el taller te confirma y listo. Te ahorras el &ldquo;¿tiene hora el jueves?&rdquo; por WhatsApp.
              </p>
            </div>
          </SpotlightCard>

          {/* 4. Talleres con notas de verdad */}
          <PhotoRevealCard
            imageSrc="/images/eval-puntualidad.jpg"
            imageAlt="Ciclista retirando su bicicleta lista en el taller"
            sizes="(max-width: 1024px) 100vw, 33vw"
            scrimClassName="absolute inset-0 bg-gradient-to-t from-black/85 via-black/40 to-transparent"
            delay={0.1}
            className="flex min-h-[300px] flex-col justify-end rounded-3xl lg:col-span-4"
          >
            <div className="relative z-10 p-7 text-white sm:p-8">
              <h3 className="text-xl font-bold leading-snug">
                Talleres con notas de verdad
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-white/90">
                Solo califica quien retiró su bici. Se evalúan cinco cosas que importan, como la puntualidad, el trabajo bien hecho y el trato, en vez de una estrella puesta al voleo.
              </p>
            </div>
          </PhotoRevealCard>

          {/* 5. La hoja de vida de tu bici */}
          <SpotlightCard
            delay={0.12}
            className="flex h-full flex-col justify-between gap-5 rounded-3xl border border-[#ADE8F4]/80 bg-[#F7FBFE] p-7 sm:p-8 lg:col-span-4"
          >
            <span className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-[#CAF0F8] text-[#023E8A]">
              <ClipboardList className="h-5 w-5" aria-hidden="true" />
            </span>
            <div className="space-y-2.5">
              <h3 className="text-xl font-bold leading-snug text-[#023E8A]">
                La hoja de vida de tu bici
              </h3>
              <p className="text-sm leading-relaxed text-[#4A5872]">
                Todo lo que se le ha hecho queda en un solo lugar: para ti, para tu mecánico y para el día que la quieras vender.
              </p>
            </div>
          </SpotlightCard>
        </div>
      </div>
    </section>
  );
}
