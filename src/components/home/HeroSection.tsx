"use client";

import * as React from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { Bike, MapPin, Search, Wrench } from "lucide-react";
import { BIKE_TYPES, COMMUNES, SERVICE_GROUPS } from "@/lib/catalog";
import { MagneticButton } from "@/components/motion/MagneticButton";
import { EditorialFade, MaskedLines } from "@/components/motion/MaskedReveal";
import { ParallaxMedia } from "@/components/motion/ParallaxMedia";

export function HeroSection() {
  const router = useRouter();
  const [serviceSlug, setServiceSlug] = React.useState("mantencion-general");
  const [communeSlug, setCommuneSlug] = React.useState("providencia");
  const [bikeTypeSlug, setBikeTypeSlug] = React.useState("ruta");

  function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    const params = new URLSearchParams();
    if (serviceSlug) params.set("servicio", serviceSlug);
    if (communeSlug) params.set("comuna", communeSlug);
    if (bikeTypeSlug) params.set("tipo", bikeTypeSlug);
    router.push(`/buscar?${params.toString()}`);
  }

  return (
    <section className="relative flex min-h-[calc(100svh-4.25rem)] w-full items-center justify-center overflow-hidden bg-[#023E8A]">
      <ParallaxMedia mode="hero" range={["0%", "6%"]} className="absolute inset-0">
        <Image
          src="/images/ima_hero.jpg"
          alt="Ciclistas recorriendo una ruta de montaña al atardecer"
          fill
          priority
          sizes="100vw"
          className="object-cover object-center"
        />
      </ParallaxMedia>

      {/* Light neutral scrim so ima_hero.jpg stays bright and vivid while white text stays legible */}
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-b from-black/20 via-black/15 to-black/45"
      />

      <div className="relative z-10 mx-auto flex w-full max-w-5xl flex-col items-center px-4 py-16 text-center sm:px-6 sm:py-24 lg:px-8">
        <MaskedLines
          as="h1"
          inView={false}
          stagger={0.08}
          lines={["Agenda tu bicicleta con", "precio fijo y hora confirmada."]}
          className="max-w-3xl text-balance text-4xl font-extrabold tracking-tight text-white [text-shadow:0_2px_18px_rgba(0,0,0,0.45)] sm:text-5xl lg:text-6xl lg:leading-[1.06]"
        />

        <EditorialFade inView={false} delay={0.18} yOffset={14}>
          <p className="mt-5 max-w-2xl text-pretty text-base font-medium leading-relaxed text-white [text-shadow:0_1px_12px_rgba(0,0,0,0.5)] sm:text-lg">
            Compara talleres compatibles en tu comuna, revisa tarifas con IVA incluido y reserva en línea.
          </p>
        </EditorialFade>

        {/* Centered horizontal search bar */}
        <EditorialFade
          inView={false}
          delay={0.26}
          yOffset={18}
          className="mt-10 w-full max-w-4xl"
        >
          <form
            onSubmit={handleSearch}
            aria-label="Buscar talleres de bicicletas"
            className="w-full rounded-2xl bg-white/95 p-3.5 text-left shadow-[0_24px_60px_rgba(3,4,94,0.38)] backdrop-blur-md sm:p-4"
          >
            <div className="grid grid-cols-1 gap-3 md:grid-cols-[1fr_1fr_1fr_auto] md:items-end">
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="hero-servicio"
                  className="flex items-center gap-1.5 text-xs font-semibold text-[#023E8A]"
                >
                  <Wrench className="h-3.5 w-3.5 shrink-0 text-[#0077B6]" aria-hidden="true" />
                  Servicio
                </label>
                <select
                  id="hero-servicio"
                  value={serviceSlug}
                  onChange={(e) => setServiceSlug(e.target.value)}
                  className="h-12 w-full rounded-xl border border-[#ADE8F4] bg-[#F7FBFE] px-3.5 text-sm font-medium text-[#0B132B] transition-colors duration-200 focus:border-[#0077B6] focus:bg-white"
                >
                  {SERVICE_GROUPS.map((group) => (
                    <optgroup key={group.slug} label={group.category}>
                      {group.services.map((service) => (
                        <option key={service.slug} value={service.slug}>
                          {service.label}
                        </option>
                      ))}
                    </optgroup>
                  ))}
                </select>
              </div>

              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="hero-comuna"
                  className="flex items-center gap-1.5 text-xs font-semibold text-[#023E8A]"
                >
                  <MapPin className="h-3.5 w-3.5 shrink-0 text-[#0077B6]" aria-hidden="true" />
                  Comuna
                </label>
                <select
                  id="hero-comuna"
                  value={communeSlug}
                  onChange={(e) => setCommuneSlug(e.target.value)}
                  className="h-12 w-full rounded-xl border border-[#ADE8F4] bg-[#F7FBFE] px-3.5 text-sm font-medium text-[#0B132B] transition-colors duration-200 focus:border-[#0077B6] focus:bg-white"
                >
                  {COMMUNES.map((commune) => (
                    <option key={commune.slug} value={commune.slug}>
                      {commune.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="hero-tipo"
                  className="flex items-center gap-1.5 text-xs font-semibold text-[#023E8A]"
                >
                  <Bike className="h-3.5 w-3.5 shrink-0 text-[#0077B6]" aria-hidden="true" />
                  Tipo de bicicleta
                </label>
                <select
                  id="hero-tipo"
                  value={bikeTypeSlug}
                  onChange={(e) => setBikeTypeSlug(e.target.value)}
                  className="h-12 w-full rounded-xl border border-[#ADE8F4] bg-[#F7FBFE] px-3.5 text-sm font-medium text-[#0B132B] transition-colors duration-200 focus:border-[#0077B6] focus:bg-white"
                >
                  {BIKE_TYPES.map((bike) => (
                    <option key={bike.slug} value={bike.slug}>
                      {bike.label}
                    </option>
                  ))}
                </select>
              </div>

              <MagneticButton
                type="submit"
                label="Buscar talleres"
                leftIcon={<Search className="h-4 w-4" aria-hidden="true" />}
                size="lg"
                className="h-12 w-full px-6 md:w-auto"
              />
            </div>
          </form>
        </EditorialFade>
      </div>
    </section>
  );
}
