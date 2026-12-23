import type { User } from "@supabase/supabase-js";
import type { WorkshopSearchCardItem } from "@/components/buscar/WorkshopSearchResults";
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
import type { createClient } from "@/lib/supabase/server";

type ServerSupabaseClient = Awaited<ReturnType<typeof createClient>>;

export interface WorkshopSearchParams {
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
}

export interface WorkshopSearchPayload {
  selectedServiceSlug: string;
  selectedServiceLabel: string;
  comunaSlug: string;
  comunaLabel: string;
  rawUbicacion: string;
  barrioLabel: string;
  upcomingLabel: string;
  freeTextFilter: string;
  tipoSlug: string;
  tipoLabel: string;
  frenos: string;
  transmision: string;
  orden: string;
  bikeIdParam: string;
  pautaParam: string;
  piezaParam: string;
  hasUnknownSpecs: boolean;
  maintenancePrefill: MaintenanceBookingPrefill | null;
  workshops: WorkshopSearchCardItem[];
}

/**
 * Shared server-side workshop search used by both `/buscar` and `/api/buscar`
 * so authenticated dashboard searches never leave `/mi-cuenta` or remount the sidebar.
 */
export async function runWorkshopSearch(
  supabase: ServerSupabaseClient,
  user: User | null,
  params: WorkshopSearchParams
): Promise<WorkshopSearchPayload> {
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

  const parsedBikeId =
    bikeIdParam && Number.isInteger(Number(bikeIdParam))
      ? Number(bikeIdParam)
      : 0;

  if (user && parsedBikeId > 0) {
    const [savedBikeResult, statusRowsResult] = await Promise.all([
      supabase
        .from("bikes")
        .select(
          "id, bike_type_slug, brake_type, drivetrain_type, odometer_km, odometer_source, odometer_updated_at, usage_condition, maintenance_started_at, maintenance_baseline_km, equipment_flags, strava_gear_id, created_at"
        )
        .eq("id", parsedBikeId)
        .eq("user_id", user.id)
        .maybeSingle(),
      pautaParam === "1"
        ? supabase
            .from("bike_component_statuses")
            .select(
              "id, bike_id, component_key, component_label, status, note, workshop_name, checked_at, source, last_serviced_km, last_serviced_at, action_performed, recommended_timeframe"
            )
            .eq("bike_id", parsedBikeId)
            .eq("user_id", user.id)
        : Promise.resolve({ data: null }),
    ]);

    const savedBike = savedBikeResult.data;
    if (savedBike) {
      if (!tipoSlug) tipoSlug = savedBike.bike_type_slug;
      if (!frenos && savedBike.brake_type !== "no_se") {
        frenos = savedBike.brake_type;
      }
      if (!transmision && savedBike.drivetrain_type !== "no_se") {
        transmision = savedBike.drivetrain_type;
      }

      if (pautaParam === "1") {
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
          statusRowsResult.data ?? []
        );
        const prefill = buildMaintenanceBookingNotes(
          report,
          piezaParam || undefined
        );
        if (prefill.pendingCount > 0) {
          maintenancePrefill = prefill;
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
    if (a.isFeatured !== b.isFeatured) {
      return Number(b.isFeatured) - Number(a.isFeatured);
    }
    return (
      b.rating_avg * 10 +
      Math.min(b.review_count, 50) * 0.05 -
      (a.rating_avg * 10 + Math.min(a.review_count, 50) * 0.05)
    );
  });

  return {
    selectedServiceSlug: selectedService.slug,
    selectedServiceLabel: selectedService.label,
    comunaSlug,
    comunaLabel: selectedCommune?.label ?? "",
    rawUbicacion,
    barrioLabel,
    upcomingLabel,
    freeTextFilter,
    tipoSlug,
    tipoLabel: selectedBikeType?.label ?? "",
    frenos,
    transmision,
    orden,
    bikeIdParam,
    pautaParam,
    piezaParam,
    hasUnknownSpecs: frenos === "no_se" || transmision === "no_se",
    maintenancePrefill,
    workshops: enrichedWorkshops,
  };
}
