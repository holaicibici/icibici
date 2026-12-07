"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Bike, MapPin, Plus, Search, Wrench } from "lucide-react";
import { BIKE_TYPES, COMMUNES, SERVICE_GROUPS } from "@/lib/catalog";
import { Button } from "@/components/ui/button";

export interface AccountBikeOption {
  id: number;
  brand: string;
  model: string | null;
  nickname: string | null;
  bike_type_slug: string;
}

interface QuickSearchWithSessionProps {
  bikes: AccountBikeOption[];
  defaultCommune: string;
}

export function QuickSearchWithSession({
  bikes,
  defaultCommune,
}: QuickSearchWithSessionProps) {
  const router = useRouter();
  const [servicio, setServicio] = React.useState("mantencion-general");
  const [comuna, setComuna] = React.useState(defaultCommune || "providencia");
  const [selectedBikeId, setSelectedBikeId] = React.useState<string>(
    bikes[0] ? String(bikes[0].id) : ""
  );
  const [fallbackBikeType, setFallbackBikeType] = React.useState("ruta");

  const activeBike = bikes.find((b) => String(b.id) === selectedBikeId);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const params = new URLSearchParams();
    if (servicio) params.set("servicio", servicio);
    if (comuna) params.set("comuna", comuna);
    if (activeBike) {
      params.set("tipo", activeBike.bike_type_slug);
      params.set("bici", String(activeBike.id));
    } else if (fallbackBikeType) {
      params.set("tipo", fallbackBikeType);
    }
    router.push(`/buscar?${params.toString()}`);
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-3xl border border-[#ADE8F4] bg-white p-5 shadow-[0_14px_40px_rgba(3,4,94,0.06)] sm:p-6"
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-bold text-[#023E8A]">
          ¿Qué servicio necesitas agendar hoy?
        </h2>
        <Link
          href="/mi-perfil?tab=bicicletas"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0077B6] hover:text-[#023E8A]"
        >
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          Administrar mis bicicletas
        </Link>
      </div>

      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3 sm:items-end">
        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="acct-servicio"
            className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-[#023E8A]"
          >
            <Wrench className="h-3.5 w-3.5 shrink-0 text-[#0077B6]" aria-hidden="true" />
            Servicio
          </label>
          <select
            id="acct-servicio"
            value={servicio}
            onChange={(e) => setServicio(e.target.value)}
            className="h-12 w-full rounded-xl border border-[#ADE8F4] bg-[#F7FBFE] px-3.5 text-sm font-medium text-[#0B132B] focus:border-[#0077B6] focus:bg-white"
          >
            {SERVICE_GROUPS.map((group) => (
              <optgroup key={group.slug} label={group.category}>
                {group.services.map((s) => (
                  <option key={s.slug} value={s.slug}>
                    {s.label}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        </div>

        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="acct-bici"
            className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-[#023E8A]"
          >
            <Bike className="h-3.5 w-3.5 shrink-0 text-[#0077B6]" aria-hidden="true" />
            {bikes.length > 0 ? "Tu bicicleta" : "Tipo de bicicleta"}
          </label>
          {bikes.length > 0 ? (
            <select
              id="acct-bici"
              value={selectedBikeId}
              onChange={(e) => setSelectedBikeId(e.target.value)}
              className="h-12 w-full rounded-xl border border-[#ADE8F4] bg-[#F7FBFE] px-3.5 text-sm font-medium text-[#0B132B] focus:border-[#0077B6] focus:bg-white"
            >
              {bikes.map((bike) => {
                const label = bike.nickname
                  ? `${bike.nickname} (${bike.brand})`
                  : bike.model
                    ? `${bike.brand} ${bike.model}`
                    : bike.brand;
                const bikeTypeLabel =
                  BIKE_TYPES.find((t) => t.slug === bike.bike_type_slug)?.label ??
                  bike.bike_type_slug;
                return (
                  <option key={bike.id} value={String(bike.id)}>
                    {label} · {bikeTypeLabel}
                  </option>
                );
              })}
            </select>
          ) : (
            <select
              id="acct-bici"
              value={fallbackBikeType}
              onChange={(e) => setFallbackBikeType(e.target.value)}
              className="h-12 w-full rounded-xl border border-[#ADE8F4] bg-[#F7FBFE] px-3.5 text-sm font-medium text-[#0B132B] focus:border-[#0077B6] focus:bg-white"
            >
              {BIKE_TYPES.map((t) => (
                <option key={t.slug} value={t.slug}>
                  {t.label}
                </option>
              ))}
            </select>
          )}
        </div>

        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="acct-comuna"
            className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-[#023E8A]"
          >
            <MapPin className="h-3.5 w-3.5 shrink-0 text-[#0077B6]" aria-hidden="true" />
            Comuna
          </label>
          <select
            id="acct-comuna"
            value={comuna}
            onChange={(e) => setComuna(e.target.value)}
            className="h-12 w-full rounded-xl border border-[#ADE8F4] bg-[#F7FBFE] px-3.5 text-sm font-medium text-[#0B132B] focus:border-[#0077B6] focus:bg-white"
          >
            {COMMUNES.map((c) => (
              <option key={c.slug} value={c.slug}>
                {c.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="mt-4 flex flex-col items-stretch justify-between gap-3 border-t border-[#E6EFF6] pt-4 sm:flex-row sm:items-center">
        {bikes.length === 0 ? (
          <p className="text-xs text-[#4A5872]">
            ¿Aún no registras tu bicicleta?{" "}
            <Link
              href="/mi-perfil?tab=bicicletas"
              className="font-bold text-[#0077B6] underline"
            >
              Agrégala aquí
            </Link>{" "}
            para no volver a ingresarla al reservar.
          </p>
        ) : (
          <p className="text-xs text-[#4A5872]">
            Filtraremos talleres compatibles con tu bicicleta seleccionada.
          </p>
        )}

        <Button type="submit" size="lg" className="shrink-0">
          <Search className="h-4 w-4" aria-hidden="true" />
          Ver talleres disponibles
        </Button>
      </div>
    </form>
  );
}
