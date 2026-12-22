import { Suspense } from "react";
import { io } from "next/cache";
import Link from "next/link";
import { ArrowLeft, Info } from "lucide-react";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { CyclistAppFrame } from "@/components/cuenta/CyclistAppFrame";
import { SearchFilterBar } from "@/components/buscar/SearchFilterBar";
import { WorkshopSearchResults } from "@/components/buscar/WorkshopSearchResults";
import { buttonVariants } from "@/components/ui/button";
import {
  BIKE_TYPES,
  COMMUNES,
  SERVICES,
  resolveCommuneSlug,
} from "@/lib/catalog";
import { findBestLocationMatch } from "@/lib/locations";
import { runWorkshopSearch } from "@/lib/buscar/search-workshops";
import { getCyclistShellData } from "@/lib/cuenta/shell-data";
import { createClient } from "@/lib/supabase/server";
import { cn } from "@/lib/utils";

interface BuscarPageProps {
  searchParams: Promise<{
    servicio?: string;
    comuna?: string;
    ubicacion?: string;
    tipo?: string;
    frenos?: string;
    transmision?: string;
    orden?: string;
    bici?: string;
    pauta?: string;
    pieza?: string;
    taller?: string;
    tab?: string;
  }>;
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

interface BuscarWorkshopListProps {
  rawParams: {
    servicio?: string;
    comuna?: string;
    ubicacion?: string;
    tipo?: string;
    frenos?: string;
    transmision?: string;
    orden?: string;
    bici?: string;
    pauta?: string;
    pieza?: string;
  };
  initialOpenSlug?: string;
  initialTab?: string;
}

async function BuscarWorkshopList({
  rawParams,
  initialOpenSlug,
  initialTab,
}: BuscarWorkshopListProps) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const payload = await runWorkshopSearch(supabase, user, rawParams);

  return (
    <>
      {payload.maintenancePrefill && (
        <div className="flex items-start gap-2.5 rounded-2xl border border-[#0077B6]/30 bg-[#EAF7FC]/80 px-4 py-3 text-xs text-[#023E8A] sm:text-sm">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#0077B6]" aria-hidden="true" />
          <span>
            {payload.maintenancePrefill.singleLabel ? (
              <>
                Enviaremos el detalle de{" "}
                <strong>{payload.maintenancePrefill.singleLabel}</strong> desde
                tu pauta al taller que elijas.
              </>
            ) : (
              <>
                Enviaremos tus{" "}
                <strong>
                  {payload.maintenancePrefill.pendingCount}{" "}
                  {payload.maintenancePrefill.pendingCount === 1
                    ? "pieza pendiente"
                    : "piezas pendientes"}
                </strong>{" "}
                desde tu pauta en una sola reserva con el taller que elijas.
              </>
            )}
          </span>
        </div>
      )}

      {payload.upcomingLabel && (
        <div className="flex items-start gap-2.5 rounded-2xl border border-[#ADE8F4] bg-white px-4 py-3 text-xs text-[#023E8A] sm:text-sm">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#0077B6]" aria-hidden="true" />
          <span>
            Todavía no tenemos talleres publicados en{" "}
            <strong>{payload.upcomingLabel}</strong>. Mientras llegamos a tu
            zona, estos talleres activos en Santiago pueden atender tu bicicleta:
          </span>
        </div>
      )}

      {payload.hasUnknownSpecs && (
        <div className="flex items-start gap-2.5 rounded-2xl border border-[#ADE8F4] bg-white px-4 py-3 text-xs text-[#023E8A] sm:text-sm">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#0077B6]" aria-hidden="true" />
          <span>
            Si marcaste &ldquo;No sé&rdquo; en frenos o transmisión, no
            restringimos tu búsqueda y el mecánico confirmará esos datos al
            recibir tu bicicleta.
          </span>
        </div>
      )}

      {payload.workshops.length === 0 ? (
        <div className="rounded-3xl border border-[#ADE8F4] bg-white p-10 text-center space-y-4">
          <p className="text-lg font-bold text-[#023E8A]">
            No encontramos talleres disponibles para esa combinación exacta.
          </p>
          <p className="mx-auto max-w-md text-sm text-[#4A5872]">
            Prueba ampliando la búsqueda a todas las comunas o seleccionando
            &ldquo;Cualquiera / No sé&rdquo; en frenos y transmisión.
          </p>
          <Link
            href={`/buscar?servicio=${payload.selectedServiceSlug}${payload.tipoSlug ? `&tipo=${payload.tipoSlug}` : ""}`}
            className={cn(buttonVariants({ variant: "primary", size: "md" }))}
          >
            Ver talleres en todas las comunas
          </Link>
        </div>
      ) : (
        <WorkshopSearchResults
          key={`${payload.selectedServiceSlug}-${payload.comunaSlug}-${payload.tipoSlug}-${initialOpenSlug ?? ""}-${initialTab ?? ""}`}
          workshops={payload.workshops}
          selectedServiceSlug={payload.selectedServiceSlug}
          selectedServiceLabel={payload.selectedServiceLabel}
          filterParams={{
            tipo: payload.tipoSlug || undefined,
            frenos: payload.frenos || undefined,
            transmision: payload.transmision || undefined,
            bici: payload.bikeIdParam || undefined,
            pauta: payload.pautaParam || undefined,
            pieza: payload.piezaParam || undefined,
          }}
          initialOpenSlug={initialOpenSlug}
          initialTab={initialTab}
          isAuthenticated={Boolean(user)}
        />
      )}
    </>
  );
}

async function BuscarShell({ searchParams }: BuscarPageProps) {
  await io();
  const params = await searchParams;
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const shellData = user ? await getCyclistShellData(supabase, user) : null;

  const servicioSlug = params.servicio || "mantencion-general";
  const rawUbicacion = params.ubicacion?.trim() || "";
  const matchedFromQuery = rawUbicacion
    ? findBestLocationMatch(rawUbicacion)
    : null;
  const comunaSlug =
    params.comuna ||
    matchedFromQuery?.communeSlug ||
    (rawUbicacion ? (resolveCommuneSlug(rawUbicacion) ?? "") : "");
  const barrioLabel =
    comunaSlug && rawUbicacion && matchedFromQuery?.kind === "barrio"
      ? matchedFromQuery.label
      : "";
  const isUpcomingLocation =
    !comunaSlug &&
    Boolean(matchedFromQuery && !matchedFromQuery.hasActiveWorkshops);
  const freeTextFilter = !comunaSlug && !isUpcomingLocation ? rawUbicacion : "";

  const selectedService =
    SERVICES.find((s) => s.slug === servicioSlug) ?? SERVICES[0];
  const selectedCommune = COMMUNES.find((c) => c.slug === comunaSlug);
  const selectedBikeType = BIKE_TYPES.find((b) => b.slug === (params.tipo || ""));

  const listKey = [
    params.servicio ?? "",
    params.comuna ?? "",
    params.ubicacion ?? "",
    params.tipo ?? "",
    params.frenos ?? "",
    params.transmision ?? "",
    params.orden ?? "",
    params.bici ?? "",
    params.pauta ?? "",
    params.pieza ?? "",
  ].join("|");

  const searchContent = (
    <>
      <div>
        <Link
          href={user ? "/mi-cuenta" : "/"}
          className="inline-flex items-center gap-2 text-sm font-semibold text-[#0077B6] hover:text-[#023E8A]"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          {user ? "Volver a Mi cuenta" : "Volver al inicio"}
        </Link>
      </div>

      <div className="space-y-2">
        <h1 className="text-3xl font-extrabold tracking-tight text-[#023E8A] sm:text-4xl">
          {selectedService.label}
          {barrioLabel && selectedCommune
            ? ` en ${barrioLabel} (${selectedCommune.label})`
            : selectedCommune
              ? ` en ${selectedCommune.label}`
              : freeTextFilter
                ? ` en "${freeTextFilter}"`
                : " en Santiago"}
          {selectedBikeType ? ` · ${selectedBikeType.label}` : ""}
        </h1>
        <p className="text-sm text-[#4A5872] sm:text-base">
          Precios fijos con IVA incluido y próxima hora disponible visibles desde el primer listado.
        </p>
      </div>

      <SearchFilterBar
        key={params.bici || "no-bike"}
        initialService={selectedService.slug}
        initialCommune={comunaSlug}
        initialLocationLabel={rawUbicacion || selectedCommune?.label || ""}
        initialBikeType={params.tipo || ""}
        initialBrakes={params.frenos || ""}
        initialDrivetrain={params.transmision || ""}
        initialSort={params.orden || "recomendados"}
        initialBikeId={params.bici || undefined}
        initialPauta={params.pauta === "1" ? "1" : undefined}
        initialPieza={params.pieza?.trim() || undefined}
      />

      <Suspense key={listKey} fallback={<WorkshopListSkeleton />}>
        <BuscarWorkshopList
          rawParams={{
            servicio: params.servicio,
            comuna: params.comuna,
            ubicacion: params.ubicacion,
            tipo: params.tipo,
            frenos: params.frenos,
            transmision: params.transmision,
            orden: params.orden,
            bici: params.bici,
            pauta: params.pauta,
            pieza: params.pieza,
          }}
          initialOpenSlug={params.taller}
          initialTab={params.tab}
        />
      </Suspense>
    </>
  );

  if (shellData) {
    return (
      <CyclistAppFrame
        activeView="buscar"
        user={shellData.user}
        counts={shellData.counts}
      >
        {searchContent}
      </CyclistAppFrame>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#F7FBFE]">
      <Navbar />

      <main className="flex-1 py-8 sm:py-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-6">
          {searchContent}
        </div>
      </main>

      <Footer />
    </div>
  );
}

export default function BuscarPage({ searchParams }: BuscarPageProps) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-dvh items-center justify-center bg-[#F7FBFE] px-4">
          <div className="w-full max-w-md rounded-3xl border border-[#ADE8F4] bg-white p-8 text-center text-sm text-[#4A5872] shadow-[0_12px_36px_rgba(2,62,138,0.06)]">
            Cargando talleres disponibles...
          </div>
        </div>
      }
    >
      <BuscarShell searchParams={searchParams} />
    </Suspense>
  );
}
