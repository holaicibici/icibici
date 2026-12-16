import { Suspense } from "react";
import { io } from "next/cache";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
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
    .select("is_suspended, suspended_reason")
    .eq("id", user.id)
    .maybeSingle();

  if (ownerProfile?.is_suspended) {
    return <SuspendedAccountBanner reason={ownerProfile.suspended_reason} />;
  }

  const { data: workshop } = await supabase
    .from("workshops")
    .select(
      "id, slug, name, commune_slug, address, phone, status, rejection_reason, rating_avg, review_count, min_advance_hours, max_daily_bikes, commission_rate_pct, opening_hours, mp_connected, mp_account_id, mp_connected_at, mp_live_mode"
    )
    .eq("owner_id", user.id)
    .maybeSingle();

  if (!workshop) {
    return (
      <div className="rounded-3xl border border-[#ADE8F4] bg-white p-10 text-center space-y-4">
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
    );
  }

  const [
    { data: bookingRows },
    { data: serviceRows },
    { data: scheduleRows },
    { data: blockedRows },
    { data: templateRows },
  ] = await Promise.all([
    supabase
      .from("bookings")
      .select(
        "id, booking_code, service_slug, service_label, price_clp, estimated_delivery, scheduled_date, scheduled_time, customer_name, customer_email, customer_phone, bike_brand, bike_model, bike_type_slug, bike_brake_type, bike_drivetrain_type, notes, mechanic_notes, status, pickup_qr_code"
      )
      .eq("workshop_id", workshop.id)
      .order("scheduled_at", { ascending: true }),
    supabase
      .from("workshop_services")
      .select(
        "service_slug, price_clp, estimated_delivery, includes_description, active"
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
    supabase
      .from("component_templates")
      .select("bike_type_slug, component_key, label, sort_order")
      .order("sort_order", { ascending: true }),
  ]);

  return (
    <WorkshopDashboardClient
      workshop={{
        ...workshop,
        rating_avg: Number(workshop.rating_avg),
        commission_rate_pct: Number(workshop.commission_rate_pct ?? 12),
        opening_hours: normalizeOpeningHours(workshop.opening_hours),
      }}
      bookings={bookingRows ?? []}
      services={serviceRows ?? []}
      schedules={scheduleRows ?? []}
      blockedDates={blockedRows ?? []}
      componentTemplates={templateRows ?? []}
      mpOAuthConfigured={isMercadoPagoOAuthConfigured() && hasAdminClientEnv()}
      initialTab={query.tab}
      mpConnectedParam={query.mp_connected === "1"}
      mpErrorParam={query.mp_error}
    />
  );
}

export default function TalleresPanelPage({ searchParams }: TalleresPageProps) {
  return (
    <div className="flex min-h-screen flex-col bg-[#F7FBFE]">
      <Navbar />
      <main className="flex-1 py-10 sm:py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Suspense
            fallback={
              <div className="rounded-3xl border border-[#ADE8F4] bg-white p-8 text-sm text-[#4A5872]">
                Cargando panel del taller...
              </div>
            }
          >
            <TalleresContent searchParams={searchParams} />
          </Suspense>
        </div>
      </main>
      <Footer />
    </div>
  );
}
