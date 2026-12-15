"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Bike, MapPin, Search, Wrench } from "lucide-react";
import {
  BIKE_TYPES,
  SERVICE_GROUPS,
} from "@/lib/catalog";
import { findBestLocationMatch, type LocationOption } from "@/lib/locations";
import { LocationAutocomplete } from "@/components/search/LocationAutocomplete";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { MagneticButton } from "@/components/motion/MagneticButton";
import { EditorialFade, MaskedLines } from "@/components/motion/MaskedReveal";
import { ParallaxMedia } from "@/components/motion/ParallaxMedia";
import { HeroBackgroundCarousel } from "@/components/home/HeroBackgroundCarousel";

export function HeroSection() {
  const router = useRouter();
  const [serviceSlug, setServiceSlug] = React.useState("mantencion-general");
  const [bikeTypeSlug, setBikeTypeSlug] = React.useState("ruta");
  const [locationQuery, setLocationQuery] = React.useState("");
  const [selectedLocation, setSelectedLocation] =
    React.useState<LocationOption | null>(null);

  function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    const params = new URLSearchParams();
    if (serviceSlug) params.set("servicio", serviceSlug);
    if (bikeTypeSlug) params.set("tipo", bikeTypeSlug);

    const trimmedLocation = locationQuery.trim();
    if (trimmedLocation) {
      const matched = selectedLocation ?? findBestLocationMatch(trimmedLocation);
      if (matched) {
        if (matched.communeSlug) {
          params.set("comuna", matched.communeSlug);
          if (matched.kind === "barrio") {
            params.set("ubicacion", matched.label);
          }
        } else if (!(matched.kind === "region" && matched.hasActiveWorkshops)) {
          params.set("ubicacion", matched.label);
        }
      } else {
        params.set("ubicacion", trimmedLocation);
      }
    }

    router.push(`/buscar?${params.toString()}`);
  }

  return (
    <section className="relative flex min-h-[calc(100svh-4.25rem)] w-full items-center justify-center overflow-hidden bg-[#023E8A]">
      <ParallaxMedia mode="hero" range={["0%", "6%"]} className="absolute inset-0">
        <HeroBackgroundCarousel />
      </ParallaxMedia>

      {/* Layered scrim: full-bleed dark gradient + centered radial halo behind headline/subtitle for WCAG-grade legibility on bright photos */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#030B1A]/60 via-[#030B1A]/45 to-[#030B1A]/65"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_70%_50%_at_50%_38%,rgba(2,10,24,0.58)_0%,rgba(2,10,24,0.22)_58%,transparent_100%)]"
      />

      <div className="relative z-10 mx-auto flex w-full max-w-5xl flex-col items-center px-4 py-16 text-center sm:px-6 sm:py-24 lg:px-8">
        <MaskedLines
          as="h1"
          inView={false}
          stagger={0.08}
          lines={["Agendar tu bici", "nunca fue tan ICI."]}
          className="max-w-3xl text-balance text-4xl font-extrabold tracking-tight text-white [text-shadow:0_2px_24px_rgba(0,0,0,0.65),0_1px_4px_rgba(0,0,0,0.45)] sm:text-5xl lg:text-6xl lg:leading-[1.06]"
        />

        <EditorialFade inView={false} delay={0.18} yOffset={14}>
          <p className="mt-5 max-w-2xl text-pretty text-base font-medium leading-relaxed text-white [text-shadow:0_2px_16px_rgba(0,0,0,0.75),0_1px_3px_rgba(0,0,0,0.55)] sm:text-lg">
            Conecta tus rutas y deja que ICIBICI lleve la cuenta de la mantención.
          </p>
        </EditorialFade>

        {/* Centered horizontal search bar */}
        <EditorialFade
          inView={false}
          delay={0.26}
          yOffset={18}
          className="relative z-20 mt-10 w-full max-w-4xl"
        >
          <form
            onSubmit={handleSearch}
            aria-label="Buscar talleres de bicicletas"
            className="w-full rounded-2xl bg-white/95 p-3.5 text-left shadow-[0_24px_60px_rgba(3,4,94,0.38)] backdrop-blur-md sm:p-4"
          >
            <div className="grid grid-cols-1 gap-3 md:grid-cols-[1fr_1fr_1.15fr_auto] md:items-end">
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
                  className="h-12 w-full rounded-xl border border-[#ADE8F4] bg-[#F7FBFE] px-3.5 font-sans text-sm font-medium text-[#0B132B] transition-colors duration-200 focus:border-[#0077B6] focus:bg-white"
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
                  className="h-12 w-full rounded-xl border border-[#ADE8F4] bg-[#F7FBFE] px-3.5 font-sans text-sm font-medium text-[#0B132B] transition-colors duration-200 focus:border-[#0077B6] focus:bg-white"
                >
                  {BIKE_TYPES.map((bike) => (
                    <option key={bike.slug} value={bike.slug}>
                      {bike.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="hero-ubicacion"
                  className="flex items-center gap-1.5 text-xs font-semibold text-[#023E8A]"
                >
                  <MapPin className="h-3.5 w-3.5 shrink-0 text-[#0077B6]" aria-hidden="true" />
                  Región, comuna o barrio
                </label>
                <LocationAutocomplete
                  id="hero-ubicacion"
                  value={locationQuery}
                  onChange={(val, opt) => {
                    setLocationQuery(val);
                    setSelectedLocation(opt);
                  }}
                  placeholder="Ej. Providencia, Barrio Italia, Las Condes..."
                />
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

        <EditorialFade inView={false} delay={0.34} yOffset={14} className="mt-5">
          <div className="inline-flex w-fit items-center gap-2.5 rounded-full border border-white/15 bg-black/50 p-2 shadow-[0_12px_32px_rgba(0,0,0,0.3)] backdrop-blur-md">
            <Link
              href="/ingresar"
              className={cn(
                buttonVariants({ variant: "ghost", size: "sm" }),
                "whitespace-nowrap shrink-0 px-4 text-sm text-white hover:bg-white/15 hover:text-white"
              )}
            >
              Ingresar
            </Link>
            <MagneticButton
              href="/registro"
              label="Crear cuenta"
              variant="primary"
              size="sm"
              className="whitespace-nowrap shrink-0 px-5 text-sm"
            />
          </div>
        </EditorialFade>
      </div>
    </section>
  );
}
