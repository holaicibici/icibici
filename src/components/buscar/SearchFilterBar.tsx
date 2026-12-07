"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Bike, MapPin, Search, Wrench } from "lucide-react";
import { BIKE_TYPES, COMMUNES, SERVICE_GROUPS } from "@/lib/catalog";
import { Button } from "@/components/ui/button";

interface SearchFilterBarProps {
  initialService: string;
  initialCommune: string;
  initialBikeType: string;
}

export function SearchFilterBar({
  initialService,
  initialCommune,
  initialBikeType,
}: SearchFilterBarProps) {
  const router = useRouter();
  const [servicio, setServicio] = React.useState(initialService);
  const [comuna, setComuna] = React.useState(initialCommune);
  const [tipo, setTipo] = React.useState(initialBikeType);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const params = new URLSearchParams();
    if (servicio) params.set("servicio", servicio);
    if (comuna) params.set("comuna", comuna);
    if (tipo) params.set("tipo", tipo);
    router.push(`/buscar?${params.toString()}`);
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-2xl border border-[#ADE8F4] bg-white p-4 shadow-[0_10px_30px_rgba(3,4,94,0.06)]"
    >
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-4 sm:items-end">
        <div className="flex flex-col gap-1">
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
            className="h-11 rounded-xl border border-[#ADE8F4] bg-[#F7FBFE] px-3 text-sm font-medium text-[#0B132B]"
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

        <div className="flex flex-col gap-1">
          <label
            htmlFor="buscar-comuna"
            className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-[#023E8A]"
          >
            <MapPin className="h-3.5 w-3.5 text-[#0077B6]" aria-hidden="true" />
            Comuna
          </label>
          <select
            id="buscar-comuna"
            value={comuna}
            onChange={(e) => setComuna(e.target.value)}
            className="h-11 rounded-xl border border-[#ADE8F4] bg-[#F7FBFE] px-3 text-sm font-medium text-[#0B132B]"
          >
            <option value="">Todas las comunas</option>
            {COMMUNES.map((c) => (
              <option key={c.slug} value={c.slug}>
                {c.label}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-col gap-1">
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
            className="h-11 rounded-xl border border-[#ADE8F4] bg-[#F7FBFE] px-3 text-sm font-medium text-[#0B132B]"
          >
            <option value="">Cualquier tipo</option>
            {BIKE_TYPES.map((b) => (
              <option key={b.slug} value={b.slug}>
                {b.label}
              </option>
            ))}
          </select>
        </div>

        <Button type="submit" size="md" className="h-11 w-full">
          <Search className="h-4 w-4" aria-hidden="true" />
          Actualizar búsqueda
        </Button>
      </div>
    </form>
  );
}
