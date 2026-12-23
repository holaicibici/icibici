import { Suspense } from "react";
import { io } from "next/cache";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { BookingFlowClient } from "@/components/reservar/BookingFlowClient";
import type { CouponValidationResult } from "@/app/reservar/[slug]/actions";
import { SERVICES } from "@/lib/catalog";
import {
  buildMaintenanceBookingNotes,
  evaluateBikeMaintenance,
  type MaintenanceBookingPrefill,
} from "@/lib/maintenance/wear-engine";
import { isMercadoPagoConfigured } from "@/lib/payments/mercadopago";
import { hasAdminClientEnv } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

interface ReservarPageProps {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{
    servicio?: string;
    tipo?: string;
    frenos?: string;
    transmision?: string;
    bici?: string;
    pauta?: string;
    pieza?: string;
    cupon?: string;
  }>;
}

async function ReservarContent({ params, searchParams }: ReservarPageProps) {
  await io();
  const { slug } = await params;
  const query = await searchParams;
  const supabase = await createClient();

  const { data: workshopRow } = await supabase
    .from("workshops")
    .select(
      `
      id,
      slug,
      name,
      commune_slug,
      address,
      rating_avg,
      review_count,
      min_advance_hours,
      mp_connected,
      supported_bike_types,
      supported_brakes,
      supported_drivetrains,
      workshop_services(
        service_slug,
        price_clp,
        estimated_delivery,
        includes_description,
        active,
        is_custom,
        custom_label,
        custom_category
      )
    `
    )
    .eq("slug", slug)
    .eq("status", "approved")
    .maybeSingle();

  if (!workshopRow) {
    notFound();
  }

  const activeServices = (workshopRow.workshop_services ?? []).filter(
    (s) => s.active
  );
  if (activeServices.length === 0) {
    notFound();
  }

  const requestedSlug = query.servicio || "mantencion-general";
  const matchedService =
    activeServices.find((s) => s.service_slug === requestedSlug) ??
    activeServices[0];
  const serviceCatalogMeta = SERVICES.find(
    (s) => s.slug === matchedService.service_slug
  );
  const matchedServiceLabel =
    matchedService.is_custom && matchedService.custom_label
      ? matchedService.custom_label
      : (serviceCatalogMeta?.label ?? matchedService.service_slug);

  const [{ data: slotRows }, { data: authData }] = await Promise.all([
    supabase.rpc("get_workshop_available_slots", {
      p_workshop_id: workshopRow.id,
      p_days: 14,
    }),
    supabase.auth.getUser(),
  ]);

  const user = authData.user;
  let initialProfile = {
    fullName: "",
    email: "",
    phone: "",
    preferredChannel: "email",
  };
  let savedBikes: {
    id: number;
    nickname: string | null;
    brand: string;
    model: string | null;
    bike_type_slug: string;
    brake_type: string;
    drivetrain_type: string;
  }[] = [];
  let maintenancePrefill: MaintenanceBookingPrefill | null = null;

  const parsedBikeId =
    query.bici && Number.isInteger(Number(query.bici))
      ? Number(query.bici)
      : null;

  if (user) {
    const [{ data: profileRow }, { data: bikeRows }] = await Promise.all([
      supabase
        .from("profiles")
        .select("full_name, phone, preferred_notification_channel")
        .eq("id", user.id)
        .maybeSingle(),
      supabase
        .from("bikes")
        .select(
          "id, nickname, brand, model, bike_type_slug, brake_type, drivetrain_type, odometer_km, odometer_source, odometer_updated_at, usage_condition, maintenance_started_at, maintenance_baseline_km, equipment_flags, strava_gear_id, created_at"
        )
        .eq("user_id", user.id)
        .is("archived_at", null)
        .order("created_at", { ascending: false }),
    ]);

    const metaName =
      typeof user.user_metadata?.full_name === "string"
        ? user.user_metadata.full_name
        : "";
    const metaPhone =
      typeof user.user_metadata?.phone === "string"
        ? user.user_metadata.phone
        : "";

    initialProfile = {
      fullName: profileRow?.full_name || metaName,
      email: user.email ?? "",
      phone: profileRow?.phone || metaPhone,
      preferredChannel: profileRow?.preferred_notification_channel || "email",
    };
    const allSavedBikes = bikeRows ?? [];
    savedBikes = allSavedBikes.map((b) => ({
      id: b.id,
      nickname: b.nickname,
      brand: b.brand,
      model: b.model,
      bike_type_slug: b.bike_type_slug,
      brake_type: b.brake_type,
      drivetrain_type: b.drivetrain_type,
    }));

    if (query.pauta === "1" && parsedBikeId) {
      const targetBike = allSavedBikes.find((b) => b.id === parsedBikeId);
      if (targetBike) {
        const { data: statusRows } = await supabase
          .from("bike_component_statuses")
          .select(
            "id, bike_id, component_key, component_label, status, note, workshop_name, checked_at, source, last_serviced_km, last_serviced_at, action_performed, recommended_timeframe"
          )
          .eq("bike_id", targetBike.id)
          .eq("user_id", user.id);

        const report = evaluateBikeMaintenance(
          {
            ...targetBike,
            equipment_flags:
              targetBike.equipment_flags &&
              typeof targetBike.equipment_flags === "object" &&
              !Array.isArray(targetBike.equipment_flags)
                ? (targetBike.equipment_flags as Record<string, unknown>)
                : {},
          },
          statusRows ?? []
        );
        const prefill = buildMaintenanceBookingNotes(
          report,
          query.pieza?.trim() || undefined
        );
        if (prefill.pendingCount > 0) {
          maintenancePrefill = prefill;
        }
      }
    }
  }

  const nextUrlParams = new URLSearchParams();
  nextUrlParams.set("servicio", matchedService.service_slug);
  if (query.tipo) nextUrlParams.set("tipo", query.tipo);
  if (query.frenos) nextUrlParams.set("frenos", query.frenos);
  if (query.transmision) nextUrlParams.set("transmision", query.transmision);
  if (query.bici) nextUrlParams.set("bici", query.bici);
  if (query.pauta === "1") {
    nextUrlParams.set("pauta", "1");
    if (query.pieza?.trim()) nextUrlParams.set("pieza", query.pieza.trim());
  }
  const backSearchUrl = `/buscar?${nextUrlParams.toString()}`;
  if (query.cupon) nextUrlParams.set("cupon", query.cupon);
  const loginNextUrl = `/reservar/${workshopRow.slug}?${nextUrlParams.toString()}`;

  let initialCoupon: CouponValidationResult | null = null;
  let initialCouponNotice: string | undefined = undefined;
  const requestedCoupon = query.cupon?.trim().toUpperCase() ?? "";

  if (user && requestedCoupon) {
    const { data: couponData } = await supabase.rpc("validate_coupon", {
      p_code: requestedCoupon,
      p_workshop_id: workshopRow.id,
      p_price_clp: matchedService.price_clp,
    });
    const couponRow = Array.isArray(couponData) ? couponData[0] : couponData;
    if (couponRow?.valid) {
      initialCoupon = {
        valid: true,
        message: couponRow.message ?? "Cupón aplicado correctamente.",
        code: couponRow.code ?? requestedCoupon,
        discountType: couponRow.discount_type ?? null,
        discountValue: Number(couponRow.discount_value ?? 0),
        discountClp: Number(couponRow.discount_clp ?? 0),
        finalPriceClp: Number(
          couponRow.final_price_clp ?? matchedService.price_clp
        ),
      };
    } else if (couponRow?.message) {
      initialCouponNotice = couponRow.message;
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <Link
          href={backSearchUrl}
          className="inline-flex items-center gap-2 text-sm font-semibold text-[#0077B6] hover:text-[#023E8A]"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Volver a talleres
        </Link>
      </div>

      <div className="space-y-1.5">
        <h1 className="text-3xl font-extrabold tracking-tight text-[#023E8A] sm:text-4xl">
          Reserva tu hora en {workshopRow.name}
        </h1>
        <p className="text-sm text-[#4A5872] sm:text-base">
          {matchedServiceLabel} · Confirmación inmediata según cupos disponibles.
        </p>
      </div>

      <BookingFlowClient
      workshop={{
        id: workshopRow.id,
        slug: workshopRow.slug,
        name: workshopRow.name,
        communeSlug: workshopRow.commune_slug,
        address: workshopRow.address,
        ratingAvg: Number(workshopRow.rating_avg),
        reviewCount: workshopRow.review_count,
        minAdvanceHours: workshopRow.min_advance_hours,
        supportedBikeTypes: workshopRow.supported_bike_types,
        supportedBrakes: workshopRow.supported_brakes,
        supportedDrivetrains: workshopRow.supported_drivetrains,
      }}
      service={{
        slug: matchedService.service_slug,
        label: matchedServiceLabel,
        priceClp: matchedService.price_clp,
        estimatedDelivery: matchedService.estimated_delivery,
        includesDescription: matchedService.includes_description,
      }}
      availableSlots={slotRows ?? []}
      isAuthenticated={Boolean(user)}
      initialProfile={initialProfile}
      savedBikes={savedBikes}
      initialBikeId={parsedBikeId}
      initialTipo={query.tipo || ""}
      initialFrenos={query.frenos || ""}
      initialTransmision={query.transmision || ""}
      initialNotes={maintenancePrefill?.text ?? ""}
      maintenancePrefill={maintenancePrefill}
      loginNextUrl={loginNextUrl}
      initialCoupon={initialCoupon}
      initialCouponNotice={initialCouponNotice}
      mercadoPagoEnabled={
        isMercadoPagoConfigured() &&
        hasAdminClientEnv() &&
        Boolean(workshopRow.mp_connected)
      }
    />
    </div>
  );
}

export default function ReservarPage({ params, searchParams }: ReservarPageProps) {
  return (
    <div className="flex min-h-screen flex-col bg-[#F7FBFE]">
      <Navbar />

      <main className="flex-1 py-8 sm:py-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-6">
          <Suspense
            fallback={
              <div className="rounded-3xl border border-[#ADE8F4] bg-white p-8 text-sm text-[#4A5872]">
                Cargando agenda del taller...
              </div>
            }
          >
            <ReservarContent params={params} searchParams={searchParams} />
          </Suspense>
        </div>
      </main>

      <Footer />
    </div>
  );
}
