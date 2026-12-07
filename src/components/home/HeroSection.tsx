"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Bike,
  CheckCircle2,
  MapPin,
  QrCode,
  Search,
  UserCheck,
  UserPlus,
  Wrench,
} from "lucide-react";
import { BIKE_TYPES, COMMUNES, SERVICE_GROUPS } from "@/lib/catalog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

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
    <section className="relative overflow-hidden bg-gradient-to-b from-[#CAF0F8]/35 via-white to-white pt-10 pb-16 sm:pt-14 sm:pb-20">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 right-0 h-96 w-96 rounded-full bg-[#90E0EF]/25 blur-3xl"
      />
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12">
          {/* Left column: Headline, Search bar, Quick account cards */}
          <div className="lg:col-span-7 space-y-7">
            <div className="space-y-4">
              <Badge variant="ice" className="px-3.5 py-1.5 text-xs font-semibold">
                <MapPin className="h-3.5 w-3.5 text-[#0077B6]" aria-hidden="true" />
                Talleres de bicicletas en tu comuna
              </Badge>

              <h1 className="text-4xl font-extrabold tracking-tight text-[#03045E] sm:text-5xl lg:text-[3.35rem] lg:leading-[1.08]">
                Agenda tu bicicleta con precio fijo y hora confirmada.
              </h1>

              <p className="max-w-2xl text-base leading-relaxed text-[#4A5872] sm:text-lg">
                Compara talleres de tu comuna compatibles con tu bicicleta, revisa tarifas con IVA incluido y reserva tu hora en línea.
              </p>
            </div>

            {/* Primary search form */}
            <form
              onSubmit={handleSearch}
              className="rounded-3xl border border-[#ADE8F4] bg-white p-4 shadow-[0_18px_45px_rgba(3,4,94,0.08)] sm:p-5"
            >
              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3 sm:items-end">
                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="hero-servicio"
                    className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-[#023E8A]"
                  >
                    <Wrench className="h-3.5 w-3.5 shrink-0 text-[#0077B6]" aria-hidden="true" />
                    ¿Qué servicio necesitas?
                  </label>
                  <select
                    id="hero-servicio"
                    value={serviceSlug}
                    onChange={(e) => setServiceSlug(e.target.value)}
                    className="h-12 w-full rounded-xl border border-[#ADE8F4] bg-[#F7FBFE] px-3.5 text-sm font-medium text-[#0B132B] transition-colors focus:border-[#0077B6] focus:bg-white"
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
                    className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-[#023E8A]"
                  >
                    <MapPin className="h-3.5 w-3.5 shrink-0 text-[#0077B6]" aria-hidden="true" />
                    ¿En qué comuna te encuentras?
                  </label>
                  <select
                    id="hero-comuna"
                    value={communeSlug}
                    onChange={(e) => setCommuneSlug(e.target.value)}
                    className="h-12 w-full rounded-xl border border-[#ADE8F4] bg-[#F7FBFE] px-3.5 text-sm font-medium text-[#0B132B] transition-colors focus:border-[#0077B6] focus:bg-white"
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
                    className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-[#023E8A]"
                  >
                    <Bike className="h-3.5 w-3.5 shrink-0 text-[#0077B6]" aria-hidden="true" />
                    Tipo de bicicleta
                  </label>
                  <select
                    id="hero-tipo"
                    value={bikeTypeSlug}
                    onChange={(e) => setBikeTypeSlug(e.target.value)}
                    className="h-12 w-full rounded-xl border border-[#ADE8F4] bg-[#F7FBFE] px-3.5 text-sm font-medium text-[#0B132B] transition-colors focus:border-[#0077B6] focus:bg-white"
                  >
                    {BIKE_TYPES.map((bike) => (
                      <option key={bike.slug} value={bike.slug}>
                        {bike.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="mt-4 flex flex-col items-stretch justify-between gap-3 border-t border-[#E6EFF6] pt-4 sm:flex-row sm:items-center">
                <p className="text-xs font-medium text-[#4A5872] sm:text-sm">
                  Puedes reservar como invitado o crear tu cuenta en un minuto.
                </p>
                <Button type="submit" size="lg" className="shrink-0 px-7">
                  <Search className="h-4 w-4" aria-hidden="true" />
                  Ver talleres y precios
                </Button>
              </div>
            </form>

            {/* Quick cyclist paths */}
            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              <Link
                href="/ingresar"
                className="group flex items-start justify-between gap-4 rounded-2xl border border-[#ADE8F4] bg-white p-4 transition-all hover:border-[#0077B6] hover:bg-[#F7FBFE]"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-sm font-bold text-[#03045E]">
                    <UserCheck className="h-4 w-4 text-[#0077B6]" aria-hidden="true" />
                    Ya tengo cuenta
                  </div>
                  <p className="text-xs leading-relaxed text-[#4A5872]">
                    Ingresa para elegir una de tus bicicletas guardadas y gestionar tus reservas.
                  </p>
                </div>
                <span className="mt-1 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#CAF0F8] text-[#03045E] transition-transform group-hover:translate-x-0.5">
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </span>
              </Link>

              <Link
                href="/registro"
                className="group flex items-start justify-between gap-4 rounded-2xl border border-[#90E0EF] bg-[#CAF0F8]/35 p-4 transition-all hover:border-[#0077B6] hover:bg-[#CAF0F8]/60"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-sm font-bold text-[#03045E]">
                    <UserPlus className="h-4 w-4 text-[#0077B6]" aria-hidden="true" />
                    Quiero crear mi cuenta
                  </div>
                  <p className="text-xs leading-relaxed text-[#4A5872]">
                    Guarda tus bicicletas, revisa el estado de sus componentes y conserva el historial de cada visita.
                  </p>
                </div>
                <span className="mt-1 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#03045E] text-white transition-transform group-hover:translate-x-0.5">
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </span>
              </Link>
            </div>
          </div>

          {/* Right column: Editorial cycling photography + floating trust pills */}
          <div className="lg:col-span-5">
            <div className="relative mx-auto max-w-md lg:max-w-none">
              <div className="relative aspect-[4/5] overflow-hidden rounded-[2rem] border-4 border-white bg-[#CAF0F8] shadow-[0_24px_60px_rgba(3,4,94,0.16)]">
                <Image
                  src="/images/hero-cyclist.jpg"
                  alt="Ciclistas sonriendo junto a sus bicicletas en un parque soleado"
                  fill
                  priority
                  sizes="(max-width: 1024px) 100vw, 42vw"
                  className="object-cover"
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-t from-[#03045E]/55 via-transparent to-transparent"
                />

                {/* Top floating pill */}
                <div className="absolute left-4 top-4 inline-flex items-center gap-2 rounded-full bg-white/95 px-3.5 py-2 text-xs font-bold text-[#03045E] shadow-md backdrop-blur">
                  <CheckCircle2 className="h-4 w-4 text-[#0077B6]" aria-hidden="true" />
                  Precio fijo IVA incluido
                </div>

                {/* Right floating pill */}
                <div className="absolute right-4 top-20 inline-flex items-center gap-2 rounded-full bg-[#03045E]/90 px-3.5 py-2 text-xs font-semibold text-white shadow-md backdrop-blur">
                  <QrCode className="h-3.5 w-3.5 text-[#48CAE4]" aria-hidden="true" />
                  Retiro validado con QR
                </div>

                {/* Bottom community strip */}
                <div className="absolute inset-x-4 bottom-4 rounded-2xl border border-white/25 bg-white/92 p-3.5 shadow-lg backdrop-blur-md">
                  <div className="flex items-center gap-3">
                    <div className="flex -space-x-2.5 shrink-0">
                      <div className="relative h-9 w-9 overflow-hidden rounded-full border-2 border-white">
                        <Image
                          src="/images/family-cycling.jpg"
                          alt="Familia en bicicleta"
                          fill
                          sizes="36px"
                          className="object-cover"
                        />
                      </div>
                      <div className="relative h-9 w-9 overflow-hidden rounded-full border-2 border-white">
                        <Image
                          src="/images/woman-cyclist.jpg"
                          alt="Mujer ciclista"
                          fill
                          sizes="36px"
                          className="object-cover"
                        />
                      </div>
                      <div className="relative h-9 w-9 overflow-hidden rounded-full border-2 border-white">
                        <Image
                          src="/images/man-cyclist.jpg"
                          alt="Hombre ciclista"
                          fill
                          sizes="36px"
                          className="object-cover"
                        />
                      </div>
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-[#03045E]">
                        Para cada forma de pedalear
                      </p>
                      <p className="truncate text-[11px] text-[#4A5872]">
                        Urbana, ruta, MTB, gravel, eléctrica y triatlón
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
