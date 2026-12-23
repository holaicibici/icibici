import { Suspense } from "react";
import { io } from "next/cache";
import Link from "next/link";
import { redirect } from "next/navigation";
import { WorkshopDashboardClient } from "@/components/talleres/WorkshopDashboardClient";
import { SuspendedAccountBanner } from "@/components/auth/SuspendedAccountBanner";
import { buttonVariants } from "@/components/ui/button";
import { isMercadoPagoOAuthConfigured } from "@/lib/payments/mercadopago";
import { normalizeOpeningHours } from "@/lib/opening-hours";
import { hasAdminClientEnv } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { cn } from "@/lib/utils";

interface TalleresPageProps {
  searchParams: Promise<{
    tab?: string;
    mp_connected?: string;
    mp_error?: string;
  }>;
}

async function TalleresContent({ searchParams }: TalleresPageProps) {
  await io();
  const query = await searchParams;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/ingresar?next=/talleres");
  }

  const { data: ownerProfile } = await supabase
    .from("profiles")
    .select(
      "role, full_name, phone, preferred_commune_slug, preferred_notification_channel, avatar_url, is_suspended, suspended_reason"
    )
    .eq("id", user.id)
    .maybeSingle();

  if (ownerProfile?.is_suspended) {
    return (
      <div className="min-h-dvh bg-[#F7FBFE] px-4 py-12 sm:px-6">
        <div className="mx-auto max-w-2xl space-y-4">
          <Link
            href="/"
            className="inline-flex text-sm font-semibold text-[#0077B6] hover:text-[#023E8A]"
          >
            Volver al inicio
          </Link>
          <SuspendedAccountBanner reason={ownerProfile.suspended_reason} />
        </div>
      </div>
    );
  }

  const { data: workshop } = await supabase
    .from("workshops")
    .select(
      "id, slug, name, commune_slug, address, phone, description, status, rejection_reason, rating_avg, review_count, min_advance_hours, max_daily_bikes, commission_rate_pct, opening_hours, mp_connected, mp_account_id, mp_connected_at, mp_live_mode"
    )
    .eq("owner_id", user.id)
    .maybeSingle();

  if (!workshop) {
    return (
      <div className="min-h-dvh bg-[#F7FBFE] px-4 py-12 sm:px-6">
        <div className="mx-auto max-w-2xl space-y-4">
          <Link
            href="/"
            className="inline-flex text-sm font-semibold text-[#0077B6] hover:text-[#023E8A]"
          >
            Volver al inicio
          </Link>
          <div className="rounded-3xl border border-[#ADE8F4] bg-white p-10 text-center space-y-4 shadow-[0_12px_36px_rgba(2,62,138,0.06)]">
            <h1 className="text-2xl font-extrabold text-[#023E8A]">
              Aún no tienes un taller asociado a esta cuenta
            </h1>
            <p className="mx-auto max-w-md text-sm text-[#4A5872]">
              Inscribe tu taller con sus tarifas fijas y compatibilidad técnica para empezar a recibir reservas en tu comuna.
            </p>
            <div className="flex flex-wrap justify-center gap-3">
              <Link
                href="/talleres/inscribir"
                className={cn(buttonVariants({ variant: "primary", size: "md" }))}
              >
                Inscribir mi taller
              </Link>
              <Link
                href="/mi-cuenta"
                className={cn(buttonVariants({ variant: "outline", size: "md" }))}
              >
                Ir a Mi cuenta
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const [
    { data: bookingRows },
    { data: serviceRows },
    { data: scheduleRows },
    { data: blockedRows },
    { data: bikeContextRaw },
  ] = await Promise.all([
    supabase
      .from("bookings")
      .select(
        "id, booking_code, service_slug, service_label, price_clp, estimated_delivery, scheduled_date, scheduled_time, scheduled_at, bike_id, customer_name, customer_email, customer_phone, bike_brand, bike_model, bike_type_slug, bike_brake_type, bike_drivetrain_type, notes, mechanic_notes, status, pickup_qr_code, ready_at, completed_at"
      )
      .eq("workshop_id", workshop.id)
      .order("scheduled_at", { ascending: true }),
    supabase
      .from("workshop_services")
      .select(
        "service_slug, price_clp, estimated_delivery, includes_description, active, is_custom, custom_label, custom_category"
      )
      .eq("workshop_id", workshop.id),
    supabase
      .from("workshop_schedules")
      .select("day_of_week, slot_time, capacity, active")
      .eq("workshop_id", workshop.id),
    supabase
      .from("workshop_blocked_dates")
      .select("id, blocked_date, reason")
      .eq("workshop_id", workshop.id)
      .order("blocked_date", { ascending: true }),
    supabase.rpc("get_workshop_bookings_bike_context", {
      p_workshop_id: workshop.id,
    }),
  ]);

  const bookingIds = (bookingRows ?? []).map((b) => b.id);
  const { data: reportRows } =
    bookingIds.length > 0
      ? await supabase
          .from("booking_component_reports")
          .select(
            "booking_id, component_key, component_label, status, note, action_performed, recommended_timeframe"
          )
          .in("booking_id", bookingIds)
      : { data: [] };

  const parsedBikeContext = (() => {
    if (
      !bikeContextRaw ||
      typeof bikeContextRaw !== "object" ||
      Array.isArray(bikeContextRaw)
    ) {
      return { bikes: [], componentStatuses: [] };
    }
    const raw = bikeContextRaw as {
      bikes?: unknown[];
      component_statuses?: unknown[];
    };
    return {
      bikes: (Array.isArray(raw.bikes) ? raw.bikes : []) as Parameters<
        typeof WorkshopDashboardClient
      >[0]["bikeContext"]["bikes"],
      componentStatuses: (Array.isArray(raw.component_statuses)
        ? raw.component_statuses
        : []) as Parameters<
        typeof WorkshopDashboardClient
      >[0]["bikeContext"]["componentStatuses"],
    };
  })();

  const metaName =
    typeof user.user_metadata?.full_name === "string"
      ? user.user_metadata.full_name
      : "";
  const metaPhone =
    typeof user.user_metadata?.phone === "string"
      ? user.user_metadata.phone
      : null;
  const metaAvatar =
    typeof user.user_metadata?.avatar_url === "string"
      ? user.user_metadata.avatar_url
      : null;

  const drawerUser = {
    id: user.id,
    email: user.email ?? "",
    fullName: ownerProfile?.full_name || metaName || "",
    phone: ownerProfile?.phone || metaPhone || null,
    preferredCommuneSlug: ownerProfile?.preferred_commune_slug ?? null,
    preferredNotificationChannel:
      ownerProfile?.preferred_notification_channel ?? "email",
    avatarUrl: ownerProfile?.avatar_url || metaAvatar || null,
    role: ownerProfile?.role ?? "workshop",
  };

  return (
    <WorkshopDashboardClient
      user={drawerUser}
      workshop={{
        ...workshop,
        rating_avg: Number(workshop.rating_avg),
        commission_rate_pct: Number(workshop.commission_rate_pct ?? 12),
        opening_hours: normalizeOpeningHours(workshop.opening_hours),
      }}
      bookings={bookingRows ?? []}
      bookingReports={reportRows ?? []}
      bikeContext={parsedBikeContext}
      services={serviceRows ?? []}
      schedules={scheduleRows ?? []}
      blockedDates={blockedRows ?? []}
      mpOAuthConfigured={isMercadoPagoOAuthConfigured() && hasAdminClientEnv()}
      initialTab={query.tab}
      mpConnectedParam={query.mp_connected === "1"}
      mpErrorParam={query.mp_error}
    />
  );
}

export default function TalleresPanelPage({ searchParams }: TalleresPageProps) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-dvh items-center justify-center bg-[#F7FBFE] px-4">
          <div className="w-full max-w-md rounded-3xl border border-[#ADE8F4] bg-white p-8 text-center text-sm text-[#4A5872] shadow-[0_12px_36px_rgba(2,62,138,0.06)]">
            Cargando panel del taller...
          </div>
        </div>
      }
    >
      <TalleresContent searchParams={searchParams} />
    </Suspense>
  );
}
