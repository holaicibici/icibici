"use client";

import * as React from "react";
import { ArrowLeft, Info } from "lucide-react";
import { SearchFilterBar } from "@/components/buscar/SearchFilterBar";
import { WorkshopSearchResults } from "@/components/buscar/WorkshopSearchResults";
import { Button } from "@/components/ui/button";
import { SERVICES } from "@/lib/catalog";
import type { WorkshopSearchPayload } from "@/lib/buscar/search-workshops";
import { cn } from "@/lib/utils";

interface DashboardWorkshopSearchViewProps {
  queryString: string;
  initialTaller?: string;
  onQueryChange: (nextParams: URLSearchParams) => void;
  onBackToInicio: () => void;
}

function WorkshopListSkeleton() {
  return (
    <div
      aria-busy="true"
      aria-label="Buscando talleres disponibles"
      className="space-y-4"
    >
      <div className="h-4 w-48 animate-pulse rounded-full bg-[#DCEEF7] motion-reduce:animate-none" />
      {[0, 1, 2].map((idx) => (
        <div
          key={idx}
          className="flex flex-col justify-between gap-6 rounded-3xl border border-[#ADE8F4]/70 bg-white p-5 shadow-[0_8px_24px_rgba(2,62,138,0.04)] sm:p-6 lg:flex-row lg:items-center"
        >
          <div className="flex flex-1 flex-col gap-5 sm:flex-row sm:items-start">
            <div className="h-44 w-full shrink-0 animate-pulse rounded-2xl bg-[#EAF7FC] motion-reduce:animate-none sm:h-36 sm:w-44" />
            <div className="min-w-0 flex-1 space-y-3 py-1">
              <div className="h-6 w-52 animate-pulse rounded-lg bg-[#EAF7FC] motion-reduce:animate-none" />
              <div className="h-4 w-72 max-w-full animate-pulse rounded-lg bg-[#F1F7FB] motion-reduce:animate-none" />
              <div className="h-4 w-56 max-w-full animate-pulse rounded-lg bg-[#F1F7FB] motion-reduce:animate-none" />
              <div className="h-4 w-40 animate-pulse rounded-lg bg-[#EAF7FC] motion-reduce:animate-none" />
            </div>
          </div>
          <div className="flex flex-col gap-2.5 border-t border-[#E6EFF6] pt-4 lg:w-52 lg:shrink-0 lg:items-end lg:border-l lg:border-t-0 lg:pl-6 lg:pt-0">
            <div className="h-7 w-24 animate-pulse rounded-lg bg-[#EAF7FC] motion-reduce:animate-none" />
            <div className="h-11 w-full animate-pulse rounded-full bg-[#DCEEF7] motion-reduce:animate-none" />
          </div>
        </div>
      ))}
    </div>
  );
}

/** Embedded workshop search view rendered inside /mi-cuenta so the left sidebar never unmounts or refreshes. */
export function DashboardWorkshopSearchView({
  queryString,
  initialTaller,
  onQueryChange,
  onBackToInicio,
}: DashboardWorkshopSearchViewProps) {
  const [resultState, setResultState] = React.useState<{
    query: string | null;
    data: WorkshopSearchPayload | null;
    error: string | null;
  }>({
    query: null,
    data: null,
    error: null,
  });

  const urlParams = React.useMemo(
    () => new URLSearchParams(queryString),
    [queryString]
  );

  React.useEffect(() => {
    const controller = new AbortController();
    const qs = queryString ? `?${queryString}` : "";

    fetch(`/api/buscar${qs}`, {
      signal: controller.signal,
      cache: "no-store",
    })
      .then(async (res) => {
        if (!res.ok) {
          throw new Error("No pudimos cargar los talleres disponibles.");
        }
        return (await res.json()) as WorkshopSearchPayload;
      })
      .then((payload) => {
        if (!controller.signal.aborted) {
          setResultState({ query: queryString, data: payload, error: null });
        }
      })
      .catch((err) => {
        if (controller.signal.aborted) return;
        setResultState((prev) => ({
          query: queryString,
          data: prev.data,
          error:
            err instanceof Error
              ? err.message
              : "No pudimos cargar los talleres disponibles.",
        }));
      });

    return () => {
      controller.abort();
    };
  }, [queryString]);

  const isLoading = resultState.query !== queryString;
  const data = resultState.data;

  const fallbackServiceSlug = urlParams.get("servicio") || "mantencion-general";
  const fallbackServiceLabel =
    SERVICES.find((s) => s.slug === fallbackServiceSlug)?.label ??
    "Mantención general";

  const headingService = data?.selectedServiceLabel ?? fallbackServiceLabel;
  const headingPlace = data
    ? data.barrioLabel && data.comunaLabel
      ? ` en ${data.barrioLabel} (${data.comunaLabel})`
      : data.comunaLabel
        ? ` en ${data.comunaLabel}`
        : data.freeTextFilter
          ? ` en "${data.freeTextFilter}"`
          : " en Santiago"
    : "";
  const headingBikeType = data?.tipoLabel ? ` · ${data.tipoLabel}` : "";

  const filterBikeId = urlParams.get("bici") || data?.bikeIdParam || undefined;

  return (
    <div className="space-y-6">
      <div>
        <button
          type="button"
          onClick={onBackToInicio}
          className="inline-flex cursor-pointer items-center gap-2 text-sm font-semibold text-[#0077B6] hover:text-[#023E8A]"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Volver a Inicio
        </button>
      </div>

      <div className="space-y-2">
        <h1 className="text-3xl font-extrabold tracking-tight text-[#023E8A] sm:text-4xl">
          {headingService}
          {headingPlace}
          {headingBikeType}
        </h1>
        <p className="text-sm text-[#4A5872] sm:text-base">
          Precios fijos con IVA incluido y próxima hora disponible visibles desde el primer listado.
        </p>
      </div>

      <SearchFilterBar
        key={filterBikeId || "no-bike"}
        initialService={urlParams.get("servicio") || "mantencion-general"}
        initialCommune={urlParams.get("comuna") || ""}
        initialLocationLabel={
          urlParams.get("ubicacion") || data?.comunaLabel || ""
        }
        initialBikeType={urlParams.get("tipo") || data?.tipoSlug || ""}
        initialBrakes={urlParams.get("frenos") || data?.frenos || ""}
        initialDrivetrain={
          urlParams.get("transmision") || data?.transmision || ""
        }
        initialSort={urlParams.get("orden") || "recomendados"}
        initialBikeId={filterBikeId}
        initialPauta={urlParams.get("pauta") === "1" ? "1" : undefined}
        initialPieza={urlParams.get("pieza") || undefined}
        isLoading={isLoading}
        onSearch={(nextParams) => onQueryChange(nextParams)}
      />

      {resultState.error && !isLoading && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-900"
        >
          <span>{resultState.error}</span>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => onQueryChange(new URLSearchParams(queryString))}
          >
            Reintentar
          </Button>
        </div>
      )}

      {data?.maintenancePrefill && (
        <div className="flex items-start gap-2.5 rounded-2xl border border-[#0077B6]/30 bg-[#EAF7FC]/80 px-4 py-3 text-xs text-[#023E8A] sm:text-sm">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#0077B6]" aria-hidden="true" />
          <span>
            {data.maintenancePrefill.singleLabel ? (
              <>
                Enviaremos el detalle de{" "}
                <strong>{data.maintenancePrefill.singleLabel}</strong> desde tu
                pauta al taller que elijas.
              </>
            ) : (
              <>
                Enviaremos tus{" "}
                <strong>
                  {data.maintenancePrefill.pendingCount}{" "}
                  {data.maintenancePrefill.pendingCount === 1
                    ? "pieza pendiente"
                    : "piezas pendientes"}
                </strong>{" "}
                desde tu pauta en una sola reserva con el taller que elijas.
              </>
            )}
          </span>
        </div>
      )}

      {data?.upcomingLabel && (
        <div className="flex items-start gap-2.5 rounded-2xl border border-[#ADE8F4] bg-white px-4 py-3 text-xs text-[#023E8A] sm:text-sm">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#0077B6]" aria-hidden="true" />
          <span>
            Todavía no tenemos talleres publicados en{" "}
            <strong>{data.upcomingLabel}</strong>. Mientras llegamos a tu zona,
            estos talleres activos en Santiago pueden atender tu bicicleta:
          </span>
        </div>
      )}

      {data?.hasUnknownSpecs && (
        <div className="flex items-start gap-2.5 rounded-2xl border border-[#ADE8F4] bg-white px-4 py-3 text-xs text-[#023E8A] sm:text-sm">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#0077B6]" aria-hidden="true" />
          <span>
            Si marcaste &ldquo;No sé&rdquo; en frenos o transmisión, no
            restringimos tu búsqueda y el mecánico confirmará esos datos al
            recibir tu bicicleta.
          </span>
        </div>
      )}

      {!data && isLoading ? (
        <WorkshopListSkeleton />
      ) : data && data.workshops.length === 0 ? (
        <div
          className={cn(
            "rounded-3xl border border-[#ADE8F4] bg-white p-10 text-center space-y-4 transition-opacity",
            isLoading && "opacity-60"
          )}
        >
          <p className="text-lg font-bold text-[#023E8A]">
            No encontramos talleres disponibles para esa combinación exacta.
          </p>
          <p className="mx-auto max-w-md text-sm text-[#4A5872]">
            Prueba ampliando la búsqueda a todas las comunas o seleccionando
            &ldquo;Cualquiera / No sé&rdquo; en frenos y transmisión.
          </p>
          <Button
            type="button"
            variant="primary"
            size="md"
            onClick={() => {
              const broader = new URLSearchParams();
              broader.set("servicio", data.selectedServiceSlug);
              if (data.tipoSlug) broader.set("tipo", data.tipoSlug);
              if (data.bikeIdParam) broader.set("bici", data.bikeIdParam);
              if (data.pautaParam === "1") {
                broader.set("pauta", "1");
                if (data.piezaParam) broader.set("pieza", data.piezaParam);
              }
              onQueryChange(broader);
            }}
          >
            Ver talleres en todas las comunas
          </Button>
        </div>
      ) : data ? (
        <div className={cn("transition-opacity duration-150", isLoading && "opacity-60")}>
          <WorkshopSearchResults
            key={`${data.selectedServiceSlug}-${data.comunaSlug}-${data.tipoSlug}-${initialTaller ?? ""}`}
            workshops={data.workshops}
            selectedServiceSlug={data.selectedServiceSlug}
            selectedServiceLabel={data.selectedServiceLabel}
            filterParams={{
              tipo: data.tipoSlug || undefined,
              frenos: data.frenos || undefined,
              transmision: data.transmision || undefined,
              bici: data.bikeIdParam || undefined,
              pauta: data.pautaParam || undefined,
              pieza: data.piezaParam || undefined,
            }}
            initialOpenSlug={initialTaller}
            isAuthenticated
          />
        </div>
      ) : null}
    </div>
  );
}
