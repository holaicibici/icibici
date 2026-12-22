"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { ArrowUpDown, Bike, Disc3, Loader2, MapPin, Search, Settings2, Wrench } from "lucide-react";
import { BIKE_TYPES, SERVICE_GROUPS } from "@/lib/catalog";
import { findBestLocationMatch, type LocationOption } from "@/lib/locations";
import { LocationAutocomplete } from "@/components/search/LocationAutocomplete";
import { Button } from "@/components/ui/button";

interface SearchFilterBarProps {
  initialService: string;
  initialCommune: string;
  initialLocationLabel: string;
  initialBikeType: string;
  initialBrakes: string;
  initialDrivetrain: string;
  initialSort: string;
  initialBikeId?: string;
  initialPauta?: string;
  initialPieza?: string;
  isLoading?: boolean;
  onSearch?: (params: URLSearchParams) => void;
}

export function SearchFilterBar({
  initialService,
  initialCommune,
  initialLocationLabel,
  initialBikeType,
  initialBrakes,
  initialDrivetrain,
  initialSort,
  initialBikeId,
  initialPauta,
  initialPieza,
  isLoading = false,
  onSearch,
}: SearchFilterBarProps) {
  const router = useRouter();
  const [isPending, startTransition] = React.useTransition();
  const [servicio, setServicio] = React.useState(initialService);
  const [locationQuery, setLocationQuery] = React.useState(initialLocationLabel);
  const [selectedLocation, setSelectedLocation] =
    React.useState<LocationOption | null>(() =>
      initialLocationLabel
        ? findBestLocationMatch(initialLocationLabel)
        : initialCommune
          ? findBestLocationMatch(initialCommune)
          : null
    );
  const [tipo, setTipo] = React.useState(initialBikeType);
  const [frenos, setFrenos] = React.useState(initialBrakes);
  const [transmision, setTransmision] = React.useState(initialDrivetrain);
  const [orden, setOrden] = React.useState(initialSort || "recomendados");

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const params = new URLSearchParams();
    if (servicio) params.set("servicio", servicio);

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

    if (tipo) params.set("tipo", tipo);
    if (frenos) params.set("frenos", frenos);
    if (transmision) params.set("transmision", transmision);
    if (orden && orden !== "recomendados") params.set("orden", orden);
    if (initialBikeId && (!tipo || tipo === initialBikeType)) {
      params.set("bici", initialBikeId);
      if (initialPauta === "1") {
        params.set("pauta", "1");
        if (initialPieza) params.set("pieza", initialPieza);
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
      className="rounded-3xl border border-[#ADE8F4] bg-white p-5 shadow-[0_10px_30px_rgba(2,62,138,0.06)] sm:p-6 space-y-4"
    >
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="buscar-servicio"
            className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-[#023E8A]"
          >
            <Wrench className="h-3.5 w-3.5 text-[#0077B6]" aria-hidden="true" />
            Servicio
          </label>
          <select
            id="buscar-servicio"
            value={servicio}
            onChange={(e) => setServicio(e.target.value)}
            className="h-11 w-full rounded-xl border border-[#ADE8F4] bg-[#F7FBFE] px-3 font-sans text-sm font-medium text-[#0B132B]"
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
            htmlFor="buscar-tipo"
            className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-[#023E8A]"
          >
            <Bike className="h-3.5 w-3.5 text-[#0077B6]" aria-hidden="true" />
            Tipo de bicicleta
          </label>
          <select
            id="buscar-tipo"
            value={tipo}
            onChange={(e) => setTipo(e.target.value)}
            className="h-11 w-full rounded-xl border border-[#ADE8F4] bg-[#F7FBFE] px-3 font-sans text-sm font-medium text-[#0B132B]"
          >
            <option value="">Cualquier tipo</option>
            {BIKE_TYPES.map((b) => (
              <option key={b.slug} value={b.slug}>
                {b.label}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="buscar-ubicacion"
            className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-[#023E8A]"
          >
            <MapPin className="h-3.5 w-3.5 text-[#0077B6]" aria-hidden="true" />
            Región, comuna o barrio
          </label>
          <LocationAutocomplete
            id="buscar-ubicacion"
            value={locationQuery}
            onChange={(val, opt) => {
              setLocationQuery(val);
              setSelectedLocation(opt);
            }}
            placeholder="Todas las comunas o busca tu sector"
            inputClassName="h-11 text-sm"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3.5 border-t border-[#E6EFF6] pt-4 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_1fr_auto] lg:items-end">
        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="buscar-frenos"
            className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-[#023E8A]"
          >
            <Disc3 className="h-3.5 w-3.5 text-[#0077B6]" aria-hidden="true" />
            Frenos
          </label>
          <select
            id="buscar-frenos"
            value={frenos}
            onChange={(e) => setFrenos(e.target.value)}
            className="h-11 w-full rounded-xl border border-[#ADE8F4] bg-[#F7FBFE] px-3 font-sans text-sm font-medium text-[#0B132B]"
          >
            <option value="">Cualquiera / No sé</option>
            <option value="mecanico">Mecánicos</option>
            <option value="hidraulico">Hidráulicos</option>
          </select>
        </div>

        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="buscar-transmision"
            className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-[#023E8A]"
          >
            <Settings2 className="h-3.5 w-3.5 text-[#0077B6]" aria-hidden="true" />
            Transmisión
          </label>
          <select
            id="buscar-transmision"
            value={transmision}
            onChange={(e) => setTransmision(e.target.value)}
            className="h-11 w-full rounded-xl border border-[#ADE8F4] bg-[#F7FBFE] px-3 font-sans text-sm font-medium text-[#0B132B]"
          >
            <option value="">Cualquiera / No sé</option>
            <option value="mecanica">Mecánica</option>
            <option value="electronica">Electrónica</option>
          </select>
        </div>

        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="buscar-orden"
            className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-[#023E8A]"
          >
            <ArrowUpDown className="h-3.5 w-3.5 text-[#0077B6]" aria-hidden="true" />
            Ordenar por
          </label>
          <select
            id="buscar-orden"
            value={orden}
            onChange={(e) => setOrden(e.target.value)}
            className="h-11 w-full rounded-xl border border-[#ADE8F4] bg-[#F7FBFE] px-3 font-sans text-sm font-medium text-[#0B132B]"
          >
            <option value="recomendados">Recomendados</option>
            <option value="precio_asc">Menor precio</option>
            <option value="mejor_puntuados">Mejor evaluados</option>
            <option value="proxima_hora">Próxima hora</option>
          </select>
        </div>

        <Button
          type="submit"
          size="md"
          disabled={isPending || isLoading}
          className="h-11 w-full px-6 lg:w-auto"
        >
          {isPending || isLoading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              Actualizando...
            </>
          ) : (
            <>
              <Search className="h-4 w-4" aria-hidden="true" />
              Actualizar búsqueda
            </>
          )}
        </Button>
      </div>
    </form>
  );
}
