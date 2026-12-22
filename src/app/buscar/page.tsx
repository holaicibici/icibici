import { Suspense } from "react";
import { io } from "next/cache";
import Link from "next/link";
import { ArrowLeft, Info } from "lucide-react";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { SearchFilterBar } from "@/components/buscar/SearchFilterBar";
import {
  WorkshopSearchResults,
  type WorkshopSearchCardItem,
} from "@/components/buscar/WorkshopSearchResults";
import { buttonVariants } from "@/components/ui/button";
import {
  BIKE_TYPES,
  COMMUNES,
  SERVICES,
  normalizeLocationText,
  resolveCommuneSlug,
} from "@/lib/catalog";
import { findBestLocationMatch } from "@/lib/locations";
import {
  buildMaintenanceBookingNotes,
  evaluateBikeMaintenance,
  type MaintenanceBookingPrefill,
} from "@/lib/maintenance/wear-engine";
import { normalizeOpeningHours } from "@/lib/opening-hours";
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

async function BuscarResults({ searchParams }: BuscarPageProps) {
  await io();
  const params = await searchParams;
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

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
  const upcomingLabel =
    isUpcomingLocation && matchedFromQuery ? matchedFromQuery.label : "";
  const freeTextFilter = !comunaSlug && !isUpcomingLocation ? rawUbicacion : "";
  let tipoSlug = params.tipo || "";
  let frenos = params.frenos || "";
  let transmision = params.transmision || "";
  const orden = params.orden || "recomendados";
  const bikeIdParam = params.bici || "";
  const pautaParam = params.pauta === "1" ? "1" : "";
  const piezaParam = params.pieza?.trim() || "";
  let maintenancePrefill: MaintenanceBookingPrefill | null = null;

  // If ?bici=ID is passed and user is signed in, pre-fill technical specs if not overridden
  if (bikeIdParam && user) {
    const parsedBikeId = Number(bikeIdParam);
    if (Number.isInteger(parsedBikeId) && parsedBikeId > 0) {
      const { data: savedBike } = await supabase
        .from("bikes")
        .select(
          "id, bike_type_slug, brake_type, drivetrain_type, odometer_km, odometer_source, odometer_updated_at, usage_condition, maintenance_started_at, maintenance_baseline_km, equipment_flags, strava_gear_id, created_at"
        )
        .eq("id", parsedBikeId)
        .eq("user_id", user.id)
        .maybeSingle();

      if (savedBike) {
        if (!tipoSlug) tipoSlug = savedBike.bike_type_slug;
        if (!frenos && savedBike.brake_type !== "no_se") {
          frenos = savedBike.brake_type;
        }
        if (!transmision && savedBike.drivetrain_type !== "no_se") {
          transmision = savedBike.drivetrain_type;
        }

        if (pautaParam === "1") {
          const { data: statusRows } = await supabase
            .from("bike_component_statuses")
            .select(
              "id, bike_id, component_key, component_label, status, note, workshop_name, checked_at, source, last_serviced_km, last_serviced_at, action_performed"
            )
            .eq("bike_id", savedBike.id)
            .eq("user_id", user.id);

          const report = evaluateBikeMaintenance(
            {
              ...savedBike,
              equipment_flags:
                savedBike.equipment_flags &&
                typeof savedBike.equipment_flags === "object" &&
                !Array.isArray(savedBike.equipment_flags)
                  ? (savedBike.equipment_flags as Record<string, unknown>)
                  : {},
            },
            statusRows ?? []
          );
          const prefill = buildMaintenanceBookingNotes(report, piezaParam || undefined);
          if (prefill.pendingCount > 0) {
            maintenancePrefill = prefill;
          }
        }
      }
    }
  }

  const selectedService =
    SERVICES.find((s) => s.slug === servicioSlug) ?? SERVICES[0];
  const selectedCommune = COMMUNES.find((c) => c.slug === comunaSlug);
  const selectedBikeType = BIKE_TYPES.find((b) => b.slug === tipoSlug);

  let query = supabase
    .from("workshops")
    .select(
      `
      id,
      slug,
      name,
      commune_slug,
      address,
      description,
      photo_path,
      opening_hours,
      supported_bike_types,
      supported_brakes,
      supported_drivetrains,
      all_brands,
      supported_brands,
      authorized_brands,
      rating_avg,
      review_count,
      is_featured,
      workshop_services!inner(
        service_slug,
        price_clp,
        estimated_delivery,
        includes_description,
        active
      )
    `
    )
    .eq("status", "approved")
    .eq("workshop_services.service_slug", selectedService.slug)
    .eq("workshop_services.active", true);

  if (comunaSlug) {
    query = query.eq("commune_slug", comunaSlug);
  }
  if (tipoSlug) {
    query = query.contains("supported_bike_types", [tipoSlug]);
  }
  if (frenos && frenos !== "no_se") {
    query = query.contains("supported_brakes", [frenos]);
  }
  if (transmision && transmision !== "no_se") {
    query = query.contains("supported_drivetrains", [transmision]);
  }

  const { data: workshopRows } = await query;

  const baseWorkshopsAll: WorkshopSearchCardItem[] = (workshopRows ?? [])
    .map((row): WorkshopSearchCardItem | null => {
      const servicesArr = Array.isArray(row.workshop_services)
        ? row.workshop_services
        : [];
      const svc = servicesArr[0];
      if (!svc) return null;
      return {
        id: row.id,
        slug: row.slug,
        name: row.name,
        commune_slug: row.commune_slug,
        address: row.address,
        description: row.description,
        photo_path: row.photo_path,
        openingHours: normalizeOpeningHours(row.opening_hours),
        supported_bike_types: row.supported_bike_types,
        supported_brakes: row.supported_brakes,
        supported_drivetrains: row.supported_drivetrains,
        allBrands: Boolean(row.all_brands),
        supportedBrands: row.supported_brands ?? [],
        authorized_brands: row.authorized_brands,
        rating_avg: Number(row.rating_avg),
        review_count: row.review_count,
        isFeatured: Boolean(row.is_featured),
        priceClp: svc.price_clp,
        estimatedDelivery: svc.estimated_delivery,
        includesDescription: svc.includes_description,
        nextSlotDate: null,
        nextSlotTime: null,
      };
    })
    .filter((w): w is WorkshopSearchCardItem => w !== null);

  const normalizedUbicacion = freeTextFilter
    ? normalizeLocationText(freeTextFilter)
    : "";
  const isBroadLocationQuery =
    !normalizedUbicacion ||
    normalizedUbicacion === "santiago" ||
    normalizedUbicacion === "rm" ||
    normalizedUbicacion.includes("metropolitana");

  const baseWorkshops =
    isBroadLocationQuery || isUpcomingLocation
      ? baseWorkshopsAll
      : baseWorkshopsAll.filter((workshop) => {
          const communeLabel =
            COMMUNES.find((c) => c.slug === workshop.commune_slug)?.label ??
            workshop.commune_slug;
          const searchable = normalizeLocationText(
            `${workshop.address} ${workshop.name} ${communeLabel}`
          );
          return searchable.includes(normalizedUbicacion);
        });

  const enrichedWorkshops = await Promise.all(
    baseWorkshops.map(async (workshop) => {
      const { data: slots } = await supabase.rpc("get_workshop_available_slots", {
        p_workshop_id: workshop.id,
        p_days: 14,
      });
      const firstOpen = (slots ?? []).find((s) => s.is_available);
      return {
        ...workshop,
        nextSlotDate: firstOpen?.slot_date ?? null,
        nextSlotTime: firstOpen?.slot_time ?? null,
      };
    })
  );

  enrichedWorkshops.sort((a, b) => {
    if (orden === "precio_asc") {
      return a.priceClp - b.priceClp;
    }
    if (orden === "mejor_puntuados") {
      return b.rating_avg - a.rating_avg || b.review_count - a.review_count;
    }
    if (orden === "proxima_hora") {
      const aKey = a.nextSlotDate
        ? `${a.nextSlotDate}T${a.nextSlotTime ?? "23:59"}`
        : "9999-12-31";
      const bKey = b.nextSlotDate
        ? `${b.nextSlotDate}T${b.nextSlotTime ?? "23:59"}`
        : "9999-12-31";
      return aKey.localeCompare(bKey);
    }
    // "recomendados": featured workshops first, then rating + review volume
    if (a.isFeatured !== b.isFeatured) {
      return Number(b.isFeatured) - Number(a.isFeatured);
    }
    return (
      b.rating_avg * 10 +
      Math.min(b.review_count, 50) * 0.05 -
      (a.rating_avg * 10 + Math.min(a.review_count, 50) * 0.05)
    );
  });

  const hasUnknownSpecs = frenos === "no_se" || transmision === "no_se";

  return (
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
        key={`${selectedService.slug}-${comunaSlug}-${rawUbicacion}-${tipoSlug}-${frenos}-${transmision}-${orden}-${bikeIdParam}-${pautaParam}-${piezaParam}`}
        initialService={selectedService.slug}
        initialCommune={comunaSlug}
        initialLocationLabel={rawUbicacion || selectedCommune?.label || ""}
        initialBikeType={tipoSlug}
        initialBrakes={frenos}
        initialDrivetrain={transmision}
        initialSort={orden}
        initialBikeId={bikeIdParam || undefined}
        initialPauta={pautaParam || undefined}
        initialPieza={piezaParam || undefined}
      />

      {maintenancePrefill && (
        <div className="flex items-start gap-2.5 rounded-2xl border border-[#0077B6]/30 bg-[#EAF7FC]/80 px-4 py-3 text-xs text-[#023E8A] sm:text-sm">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#0077B6]" aria-hidden="true" />
          <span>
            {maintenancePrefill.singleLabel ? (
              <>
                Enviaremos el detalle de <strong>{maintenancePrefill.singleLabel}</strong> desde tu pauta al taller que elijas.
              </>
            ) : (
              <>
                Enviaremos tus{" "}
                <strong>
                  {maintenancePrefill.pendingCount}{" "}
                  {maintenancePrefill.pendingCount === 1
                    ? "pieza pendiente"
                    : "piezas pendientes"}
                </strong>{" "}
                desde tu pauta en una sola reserva con el taller que elijas.
              </>
            )}
          </span>
        </div>
      )}

      {upcomingLabel && (
        <div className="flex items-start gap-2.5 rounded-2xl border border-[#ADE8F4] bg-white px-4 py-3 text-xs text-[#023E8A] sm:text-sm">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#0077B6]" aria-hidden="true" />
          <span>
            Todavía no tenemos talleres publicados en <strong>{upcomingLabel}</strong>. Mientras llegamos a tu zona, estos talleres activos en Santiago pueden atender tu bicicleta:
          </span>
        </div>
      )}

      {hasUnknownSpecs && (
        <div className="flex items-start gap-2.5 rounded-2xl border border-[#ADE8F4] bg-white px-4 py-3 text-xs text-[#023E8A] sm:text-sm">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#0077B6]" aria-hidden="true" />
          <span>
            Si marcaste &ldquo;No sé&rdquo; en frenos o transmisión, no restringimos tu búsqueda y el mecánico confirmará esos datos al recibir tu bicicleta.
          </span>
        </div>
      )}

      {enrichedWorkshops.length === 0 ? (
        <div className="rounded-3xl border border-[#ADE8F4] bg-white p-10 text-center space-y-4">
          <p className="text-lg font-bold text-[#023E8A]">
            No encontramos talleres disponibles para esa combinación exacta.
          </p>
          <p className="mx-auto max-w-md text-sm text-[#4A5872]">
            Prueba ampliando la búsqueda a todas las comunas o seleccionando &ldquo;Cualquiera / No sé&rdquo; en frenos y transmisión.
          </p>
          <Link
            href={`/buscar?servicio=${selectedService.slug}${tipoSlug ? `&tipo=${tipoSlug}` : ""}`}
            className={cn(buttonVariants({ variant: "primary", size: "md" }))}
          >
            Ver talleres en todas las comunas
          </Link>
        </div>
      ) : (
        <WorkshopSearchResults
          key={`${selectedService.slug}-${comunaSlug}-${tipoSlug}-${params.taller ?? ""}-${params.tab ?? ""}`}
          workshops={enrichedWorkshops}
          selectedServiceSlug={selectedService.slug}
          selectedServiceLabel={selectedService.label}
          filterParams={{
            tipo: tipoSlug || undefined,
            frenos: frenos || undefined,
            transmision: transmision || undefined,
            bici: bikeIdParam || undefined,
            pauta: pautaParam || undefined,
            pieza: piezaParam || undefined,
          }}
          initialOpenSlug={params.taller}
          initialTab={params.tab}
          isAuthenticated={Boolean(user)}
        />
      )}
    </>
  );
}

export default function BuscarPage({ searchParams }: BuscarPageProps) {
  return (
    <div className="flex min-h-screen flex-col bg-[#F7FBFE]">
      <Navbar />

      <main className="flex-1 py-8 sm:py-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-6">
          <Suspense
            fallback={
              <div className="rounded-3xl border border-[#ADE8F4] bg-white p-8 text-sm text-[#4A5872]">
                Cargando talleres disponibles...
              </div>
            }
          >
            <BuscarResults searchParams={searchParams} />
          </Suspense>
        </div>
      </main>

      <Footer />
    </div>
  );
}
