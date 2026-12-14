import { Suspense } from "react";
import { io } from "next/cache";
import Link from "next/link";
import { redirect } from "next/navigation";
import {
  AlertTriangle,
  ArrowRight,
  Calendar,
  CheckCircle2,
  MapPin,
  QrCode,
} from "lucide-react";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { UserAvatar } from "@/components/ui/UserAvatar";
import { QuickSearchWithSession } from "@/components/cuenta/QuickSearchWithSession";
import { OpenProfileDrawerButton } from "@/components/perfil/OpenProfileDrawerButton";
import {
  MiPerfilTabs,
  type PerfilTabKey,
} from "@/components/perfil/MiPerfilTabs";
import { SuspendedAccountBanner } from "@/components/auth/SuspendedAccountBanner";
import { COMMUNES } from "@/lib/catalog";
import {
  ACTIVE_BOOKING_STATUSES,
  BOOKING_STATUS_META,
  formatBookingDate,
  formatBookingTime,
  type BookingStatus,
} from "@/lib/bookings";
import { createClient } from "@/lib/supabase/server";
import { cn } from "@/lib/utils";

interface MiCuentaPageProps {
  searchParams: Promise<{
    tab?: string;
  }>;
}

function normalizeTab(raw?: string): PerfilTabKey {
  if (raw === "reservas" || raw === "bicicletas" || raw === "historial") {
    return raw;
  }
  return "bicicletas";
}

async function MiCuentaContent({ searchParams }: MiCuentaPageProps) {
  await io();
  const params = await searchParams;
  const initialTab = normalizeTab(params.tab);

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    const nextUrl = params.tab
      ? `/mi-cuenta?tab=${encodeURIComponent(initialTab)}`
      : "/mi-cuenta";
    redirect(`/ingresar?next=${encodeURIComponent(nextUrl)}`);
  }

  const [
    { data: profile },
    { data: bikeRows },
    { data: statusRows },
    { data: bookingRows },
  ] = await Promise.all([
    supabase
      .from("profiles")
      .select(
        "full_name, preferred_commune_slug, avatar_url, is_suspended, suspended_reason"
      )
      .eq("id", user.id)
      .maybeSingle(),
    supabase
      .from("bikes")
      .select(
        "id, nickname, brand, model, bike_type_slug, brake_type, drivetrain_type, archived_at"
      )
      .eq("user_id", user.id)
      .order("created_at", { ascending: false }),
    supabase
      .from("bike_component_statuses")
      .select(
        "id, bike_id, component_key, component_label, status, note, workshop_name, checked_at"
      )
      .eq("user_id", user.id),
    supabase
      .from("bookings")
      .select(
        "id, booking_code, guest_token, service_label, price_clp, estimated_delivery, scheduled_date, scheduled_time, scheduled_at, bike_id, bike_brand, bike_model, bike_type_slug, status, reschedule_count, pickup_qr_code, cancellation_refund_pct, workshops(name, commune_slug, address)"
      )
      .eq("user_id", user.id)
      .order("scheduled_at", { ascending: false }),
  ]);

  if (profile?.is_suspended) {
    return <SuspendedAccountBanner reason={profile.suspended_reason} />;
  }

  const allBikes = bikeRows ?? [];
  const activeBikes = allBikes.filter((b) => !b.archived_at);
  const allStatuses = statusRows ?? [];
  const alerts = allStatuses.filter(
    (s) => s.status === "cambiar_ahora" || s.status === "revisar_pronto"
  );

  const bookings = (bookingRows ?? []).map((row) => {
    const w = Array.isArray(row.workshops) ? row.workshops[0] : row.workshops;
    return {
      id: row.id,
      booking_code: row.booking_code,
      guest_token: row.guest_token,
      service_label: row.service_label,
      price_clp: row.price_clp,
      estimated_delivery: row.estimated_delivery,
      scheduled_date: row.scheduled_date,
      scheduled_time: row.scheduled_time,
      scheduled_at: row.scheduled_at,
      bike_id: row.bike_id,
      bike_brand: row.bike_brand,
      bike_model: row.bike_model,
      bike_type_slug: row.bike_type_slug,
      status: row.status,
      reschedule_count: row.reschedule_count,
      pickup_qr_code: row.pickup_qr_code,
      cancellation_refund_pct: row.cancellation_refund_pct,
      workshop_name: w?.name ?? "Taller",
      workshop_commune_slug: w?.commune_slug ?? "",
      workshop_address: w?.address ?? "",
    };
  });

  const activeBookingsAscending = [...bookings]
    .filter((b) => ACTIVE_BOOKING_STATUSES.has(b.status))
    .sort((a, b) => a.scheduled_at.localeCompare(b.scheduled_at));
  const nextBooking = activeBookingsAscending[0] ?? null;

  const metaName =
    typeof user.user_metadata?.full_name === "string"
      ? user.user_metadata.full_name
      : "";
  const effectiveName = (
    profile?.full_name ||
    metaName ||
    user.email ||
    "ciclista"
  ).trim();
  const displayName = effectiveName.split(" ")[0];
  const avatarUrl =
    profile?.avatar_url ||
    (typeof user.user_metadata?.avatar_url === "string"
      ? user.user_metadata.avatar_url
      : null);
  const nameParts = effectiveName.split(/\s+/).filter(Boolean);
  const avatarInitials =
    nameParts.length >= 2
      ? `${nameParts[0][0]}${nameParts[1][0]}`.toUpperCase()
      : effectiveName.slice(0, 2).toUpperCase();
  const defaultCommune = profile?.preferred_commune_slug ?? "";

  return (
    <div className="space-y-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div className="flex items-center gap-4">
          <UserAvatar
            avatarUrl={avatarUrl}
            initials={avatarInitials}
            alt={effectiveName}
            size="lg"
          />
          <div className="space-y-1">
            <h1 className="text-3xl font-extrabold tracking-tight text-[#023E8A] sm:text-4xl">
              Hola, {displayName}
            </h1>
            <p className="text-sm text-[#4A5872] sm:text-base">
              Agenda una mantención, revisa tus bicicletas guardadas o consulta
              tus reservas.
            </p>
          </div>
        </div>

        <OpenProfileDrawerButton />
      </div>

      {/* Q10: Pre-filled quick search with session */}
      <QuickSearchWithSession
        bikes={activeBikes}
        defaultCommune={defaultCommune}
      />

      {/* Next active booking highlight */}
      {nextBooking && (
        <section className="rounded-3xl border border-[#ADE8F4] bg-[#023E8A] p-6 text-white shadow-[0_12px_36px_rgba(2,62,138,0.18)] sm:p-7">
          <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-[#90E0EF]">
                  Próxima reserva · {nextBooking.booking_code}
                </span>
                <Badge variant="ice">
                  {(
                    BOOKING_STATUS_META[nextBooking.status as BookingStatus] ??
                    BOOKING_STATUS_META.confirmed
                  ).label}
                </Badge>
              </div>
              <h2 className="text-xl font-extrabold text-white">
                {nextBooking.service_label} — {nextBooking.workshop_name}
              </h2>
              <div className="flex flex-wrap gap-4 text-xs text-[#CAF0F8]">
                <span className="inline-flex items-center gap-1.5">
                  <Calendar
                    className="h-3.5 w-3.5 text-[#48CAE4]"
                    aria-hidden="true"
                  />
                  {formatBookingDate(nextBooking.scheduled_date)} ·{" "}
                  {formatBookingTime(nextBooking.scheduled_time)}
                </span>
                {nextBooking.workshop_address && (
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin
                      className="h-3.5 w-3.5 text-[#48CAE4]"
                      aria-hidden="true"
                    />
                    {nextBooking.workshop_address} (
                    {COMMUNES.find(
                      (c) => c.slug === nextBooking.workshop_commune_slug
                    )?.label ?? nextBooking.workshop_commune_slug}
                    )
                  </span>
                )}
                <span className="inline-flex items-center gap-1.5 font-mono">
                  <QrCode
                    className="h-3.5 w-3.5 text-[#48CAE4]"
                    aria-hidden="true"
                  />
                  {nextBooking.pickup_qr_code}
                </span>
              </div>
            </div>

            <Link
              href={`/mi-reserva/${nextBooking.guest_token}`}
              className={cn(
                buttonVariants({ variant: "white", size: "md" }),
                "shrink-0"
              )}
            >
              Ver reserva y QR
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </section>
      )}

      {/* Component wear alerts */}
      {alerts.length > 0 ? (
        <section className="rounded-3xl border border-amber-200 bg-amber-50/70 p-6 space-y-3">
          <div className="flex items-center gap-2 text-amber-900">
            <AlertTriangle
              className="h-5 w-5 text-amber-600"
              aria-hidden="true"
            />
            <h2 className="text-base font-bold">
              Componentes por revisar ({alerts.length})
            </h2>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {alerts.map((alert) => {
              const bike = activeBikes.find((b) => b.id === alert.bike_id);
              const bikeName = bike
                ? bike.nickname ||
                  `${bike.brand}${bike.model ? ` ${bike.model}` : ""}`
                : "Tu bicicleta";
              return (
                <div
                  key={alert.id}
                  className="flex items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-white p-4"
                >
                  <div>
                    <p className="text-sm font-bold text-[#023E8A]">
                      {alert.component_label}
                    </p>
                    <p className="text-xs text-[#4A5872]">
                      {bikeName}
                      {alert.workshop_name ? ` · ${alert.workshop_name}` : ""}
                    </p>
                  </div>
                  <Badge
                    variant={
                      alert.status === "cambiar_ahora" ? "danger" : "warning"
                    }
                  >
                    {alert.status === "cambiar_ahora"
                      ? "Cambiar ahora"
                      : "Revisar pronto"}
                  </Badge>
                </div>
              );
            })}
          </div>
        </section>
      ) : (
        <section className="flex items-center gap-3 rounded-2xl border border-[#ADE8F4] bg-white p-4 text-sm text-[#4A5872]">
          <CheckCircle2
            className="h-5 w-5 shrink-0 text-[#0077B6]"
            aria-hidden="true"
          />
          <span>
            No tienes alertas de componentes pendientes. Tras cada visita al
            taller, aquí verás el diagnóstico actualizado de tus bicicletas.
          </span>
        </section>
      )}

      {/* Unified activity tabs: Mis bicicletas, Mis reservas, Historial */}
      <MiPerfilTabs
        defaultCommuneSlug={profile?.preferred_commune_slug ?? null}
        bikes={allBikes}
        componentStatuses={allStatuses}
        bookings={bookings}
        initialTab={initialTab}
      />
    </div>
  );
}

export default function MiCuentaPage({ searchParams }: MiCuentaPageProps) {
  return (
    <div className="flex min-h-screen flex-col bg-[#F7FBFE]">
      <Navbar />
      <main className="flex-1 py-10 sm:py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Suspense
            fallback={
              <div className="rounded-3xl border border-[#ADE8F4] bg-white p-8 text-sm text-[#4A5872]">
                Cargando tu cuenta...
              </div>
            }
          >
            <MiCuentaContent searchParams={searchParams} />
          </Suspense>
        </div>
      </main>
      <Footer />
    </div>
  );
}
