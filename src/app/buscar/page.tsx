import { Suspense } from "react";
import { io } from "next/cache";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Clock,
  Info,
  MapPin,
  Star,
} from "lucide-react";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { SearchFilterBar } from "@/components/buscar/SearchFilterBar";
import { buttonVariants } from "@/components/ui/button";
import {
  BIKE_TYPES,
  COMMUNES,
  SERVICES,
  formatClp,
  normalizeLocationText,
  resolveCommuneSlug,
} from "@/lib/catalog";
import { findBestLocationMatch } from "@/lib/locations";
import { formatBookingDate, formatBookingTime } from "@/lib/bookings";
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
  }>;
}

interface WorkshopWithService {
  id: number;
  slug: string;
  name: string;
  commune_slug: string;
  address: string;
  photo_path: string | null;
  supported_bike_types: string[];
  supported_brakes: string[];
  supported_drivetrains: string[];
  authorized_brands: string[];
  rating_avg: number;
  review_count: number;
  isFeatured: boolean;
  priceClp: number;
  estimatedDelivery: string;
  includesDescription: string;
  nextSlotDate: string | null;
  nextSlotTime: string | null;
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

  // If ?bici=ID is passed and user is signed in, pre-fill technical specs if not overridden
  if (bikeIdParam && user) {
    const parsedBikeId = Number(bikeIdParam);
    if (Number.isInteger(parsedBikeId) && parsedBikeId > 0) {
      const { data: savedBike } = await supabase
        .from("bikes")
        .select("bike_type_slug, brake_type, drivetrain_type")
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
      photo_path,
      supported_bike_types,
      supported_brakes,
      supported_drivetrains,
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

  const baseWorkshopsAll: WorkshopWithService[] = (workshopRows ?? [])
    .map((row): WorkshopWithService | null => {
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
        photo_path: row.photo_path,
        supported_bike_types: row.supported_bike_types,
        supported_brakes: row.supported_brakes,
        supported_drivetrains: row.supported_drivetrains,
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
    .filter((w): w is WorkshopWithService => w !== null);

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
        key={`${selectedService.slug}-${comunaSlug}-${rawUbicacion}-${tipoSlug}-${frenos}-${transmision}-${orden}-${bikeIdParam}`}
        initialService={selectedService.slug}
        initialCommune={comunaSlug}
        initialLocationLabel={rawUbicacion || selectedCommune?.label || ""}
        initialBikeType={tipoSlug}
        initialBrakes={frenos}
        initialDrivetrain={transmision}
        initialSort={orden}
        initialBikeId={bikeIdParam || undefined}
      />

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
        <div className="space-y-4">
          <p className="text-xs font-semibold text-[#4A5872]">
            {enrichedWorkshops.length}{" "}
            {enrichedWorkshops.length === 1
              ? "taller compatible encontrado"
              : "talleres compatibles encontrados"}
          </p>

          {enrichedWorkshops.map((workshop) => {
            const reserveParams = new URLSearchParams();
            reserveParams.set("servicio", selectedService.slug);
            if (tipoSlug) reserveParams.set("tipo", tipoSlug);
            if (frenos) reserveParams.set("frenos", frenos);
            if (transmision) reserveParams.set("transmision", transmision);
            if (bikeIdParam) reserveParams.set("bici", bikeIdParam);

            const communeLabel =
              COMMUNES.find((c) => c.slug === workshop.commune_slug)?.label ??
              workshop.commune_slug;

            return (
              <article
                key={workshop.id}
                className="flex flex-col justify-between gap-6 overflow-hidden rounded-3xl border border-[#ADE8F4] bg-white p-5 shadow-[0_8px_24px_rgba(2,62,138,0.05)] sm:p-6 lg:flex-row lg:items-center"
              >
                <div className="flex flex-1 flex-col gap-5 sm:flex-row sm:items-start">
                  <div className="relative h-44 w-full shrink-0 overflow-hidden rounded-2xl bg-[#CAF0F8] sm:h-36 sm:w-44">
                    <Image
                      src={workshop.photo_path || "/images/eval-puntualidad.jpg"}
                      alt={workshop.name}
                      fill
                      sizes="(max-width: 640px) 100vw, 176px"
                      className="object-cover"
                    />
                  </div>

                  <div className="min-w-0 flex-1 space-y-2.5">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <h2 className="text-xl font-bold text-[#023E8A]">
                        {workshop.name}
                      </h2>
                      {workshop.isFeatured && (
                        <span className="inline-flex items-center rounded-full bg-[#023E8A] px-2.5 py-0.5 text-[11px] font-bold text-white">
                          Destacado
                        </span>
                      )}
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#CAF0F8] px-2.5 py-0.5 text-xs font-bold text-[#023E8A]">
                        <Star
                          className="h-3.5 w-3.5 fill-[#0077B6] text-[#0077B6]"
                          aria-hidden="true"
                        />
                        {workshop.rating_avg.toFixed(1)} ({workshop.review_count})
                      </span>
                    </div>

                    <p className="flex items-center gap-1.5 text-sm text-[#4A5872]">
                      <MapPin
                        className="h-4 w-4 shrink-0 text-[#0077B6]"
                        aria-hidden="true"
                      />
                      <span>
                        {workshop.address} · {communeLabel}
                      </span>
                    </p>

                    {workshop.includesDescription && (
                      <p className="text-sm leading-relaxed text-[#0B132B]">
                        {workshop.includesDescription}
                      </p>
                    )}

                    <div className="flex flex-wrap gap-2 pt-1 text-xs">
                      <span className="inline-flex items-center gap-1 rounded-full border border-[#ADE8F4] bg-[#F7FBFE] px-3 py-1 font-medium text-[#023E8A]">
                        <Clock className="h-3.5 w-3.5 text-[#0077B6]" aria-hidden="true" />
                        Entrega estimada: {workshop.estimatedDelivery}
                      </span>
                      <span className="inline-flex items-center gap-1 rounded-full border border-[#ADE8F4] bg-[#F7FBFE] px-3 py-1 font-medium text-[#023E8A]">
                        <Calendar className="h-3.5 w-3.5 text-[#0077B6]" aria-hidden="true" />
                        {workshop.nextSlotDate && workshop.nextSlotTime
                          ? `Próxima hora: ${formatBookingDate(workshop.nextSlotDate)} ${formatBookingTime(workshop.nextSlotTime)}`
                          : "Sin horas próximas"}
                      </span>
                      {workshop.authorized_brands.length > 0 && (
                        <span className="inline-flex items-center gap-1 rounded-full border border-[#ADE8F4] bg-white px-3 py-1 font-medium text-[#023E8A]">
                          <CheckCircle2
                            className="h-3.5 w-3.5 text-[#0077B6]"
                            aria-hidden="true"
                          />
                          Autorizado: {workshop.authorized_brands.join(", ")}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex flex-row items-center justify-between gap-4 border-t border-[#E6EFF6] pt-4 lg:w-52 lg:shrink-0 lg:flex-col lg:items-end lg:border-l lg:border-t-0 lg:pl-6 lg:pt-0">
                  <div className="lg:text-right">
                    <p className="text-xs font-semibold uppercase tracking-wide text-[#4A5872]">
                      Precio fijo IVA incl.
                    </p>
                    <p className="font-[family-name:var(--font-display)] text-2xl font-extrabold text-[#023E8A]">
                      {formatClp(workshop.priceClp)}
                    </p>
                  </div>

                  <Link
                    href={`/reservar/${workshop.slug}?${reserveParams.toString()}`}
                    className={cn(
                      buttonVariants({ variant: "primary", size: "md" }),
                      "px-6"
                    )}
                  >
                    Reservar hora
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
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
