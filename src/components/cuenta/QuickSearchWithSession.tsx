"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Bike, Loader2, MapPin, Plus, Search, Wrench } from "lucide-react";
import { BIKE_TYPES, SERVICE_GROUPS } from "@/lib/catalog";
import { findBestLocationMatch, type LocationOption } from "@/lib/locations";
import { LocationAutocomplete } from "@/components/search/LocationAutocomplete";
import { focusAccountTab } from "@/components/perfil/MiPerfilTabs";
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
  onManageBikes?: () => void;
  onSearch?: (params: URLSearchParams) => void;
}

export function QuickSearchWithSession({
  bikes,
  defaultCommune,
  onManageBikes,
  onSearch,
}: QuickSearchWithSessionProps) {
  const router = useRouter();
  const [isPending, startTransition] = React.useTransition();
  const [servicio, setServicio] = React.useState("mantencion-general");
  const [selectedBikeId, setSelectedBikeId] = React.useState<string>(
    bikes[0] ? String(bikes[0].id) : ""
  );
  const [fallbackBikeType, setFallbackBikeType] = React.useState("ruta");

  const initialMatch = React.useMemo(
    () => (defaultCommune ? findBestLocationMatch(defaultCommune) : null),
    [defaultCommune]
  );
  const [locationQuery, setLocationQuery] = React.useState(
    () => initialMatch?.label ?? ""
  );
  const [selectedLocation, setSelectedLocation] =
    React.useState<LocationOption | null>(() => initialMatch);

  const activeBike = bikes.find((b) => String(b.id) === selectedBikeId);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const params = new URLSearchParams();
    if (servicio) params.set("servicio", servicio);
    if (activeBike) {
      params.set("tipo", activeBike.bike_type_slug);
      params.set("bici", String(activeBike.id));
    } else if (fallbackBikeType) {
      params.set("tipo", fallbackBikeType);
    }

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

    if (onSearch) {
      onSearch(params);
      return;
    }

    startTransition(() => {
      router.push(`/buscar?${params.toString()}`);
    });
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="relative z-20 rounded-3xl border border-[#ADE8F4] bg-white p-6 shadow-[0_14px_40px_rgba(2,62,138,0.06)] sm:p-8"
    >
      <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-bold text-[#023E8A] sm:text-xl">
          ¿Qué servicio necesitas agendar hoy?
        </h2>
        <button
          type="button"
          onClick={() =>
            onManageBikes ? onManageBikes() : focusAccountTab("bicicletas")
          }
          className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0077B6] hover:text-[#023E8A] cursor-pointer"
        >
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          Administrar mis bicicletas
        </button>
      </div>

      <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2 lg:grid-cols-[1fr_1fr_1.15fr_auto] lg:items-end">
        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="acct-servicio"
            className="flex items-center gap-1.5 text-xs font-semibold text-[#023E8A]"
          >
            <Wrench className="h-3.5 w-3.5 shrink-0 text-[#0077B6]" aria-hidden="true" />
            Servicio
          </label>
          <select
            id="acct-servicio"
            value={servicio}
            onChange={(e) => setServicio(e.target.value)}
            className="h-12 w-full rounded-xl border border-[#ADE8F4] bg-[#F7FBFE] px-3.5 font-sans text-sm font-medium text-[#0B132B] transition-colors duration-200 focus:border-[#0077B6] focus:bg-white"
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
            className="flex items-center gap-1.5 text-xs font-semibold text-[#023E8A]"
          >
            <Bike className="h-3.5 w-3.5 shrink-0 text-[#0077B6]" aria-hidden="true" />
            {bikes.length > 0 ? "Tu bicicleta" : "Tipo de bicicleta"}
          </label>
          {bikes.length > 0 ? (
            <select
              id="acct-bici"
              value={selectedBikeId}
              onChange={(e) => setSelectedBikeId(e.target.value)}
              className="h-12 w-full rounded-xl border border-[#ADE8F4] bg-[#F7FBFE] px-3.5 font-sans text-sm font-medium text-[#0B132B] transition-colors duration-200 focus:border-[#0077B6] focus:bg-white"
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
              className="h-12 w-full rounded-xl border border-[#ADE8F4] bg-[#F7FBFE] px-3.5 font-sans text-sm font-medium text-[#0B132B] transition-colors duration-200 focus:border-[#0077B6] focus:bg-white"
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
            htmlFor="acct-ubicacion"
            className="flex items-center gap-1.5 text-xs font-semibold text-[#023E8A]"
          >
            <MapPin className="h-3.5 w-3.5 shrink-0 text-[#0077B6]" aria-hidden="true" />
            Región, comuna o barrio
          </label>
          <LocationAutocomplete
            id="acct-ubicacion"
            value={locationQuery}
            onChange={(val, opt) => {
              setLocationQuery(val);
              setSelectedLocation(opt);
            }}
            placeholder="Ej. Providencia, Barrio Italia, Las Condes..."
          />
        </div>

        <Button
          type="submit"
          size="lg"
          disabled={isPending}
          className="h-12 w-full shrink-0 px-6 lg:w-auto"
        >
          {isPending ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              Buscando...
            </>
          ) : (
            <>
              <Search className="h-4 w-4" aria-hidden="true" />
              Buscar talleres
            </>
          )}
        </Button>
      </div>

      {bikes.length === 0 && (
        <p className="mt-4 border-t border-[#E6EFF6] pt-4 text-xs text-[#4A5872]">
          ¿Aún no registras tu bicicleta?{" "}
          <button
            type="button"
            onClick={() =>
              onManageBikes ? onManageBikes() : focusAccountTab("bicicletas")
            }
            className="font-bold text-[#0077B6] underline cursor-pointer"
          >
            Agrégala aquí
          </button>{" "}
          para no volver a ingresarla al reservar.
        </p>
      )}
    </form>
  );
}
