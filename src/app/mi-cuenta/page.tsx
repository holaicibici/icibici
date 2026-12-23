import { Suspense } from "react";
import { io } from "next/cache";
import Link from "next/link";
import { redirect } from "next/navigation";
import {
  CyclistDashboardShell,
  type AccountViewKey,
} from "@/components/cuenta/CyclistDashboardShell";
import { SuspendedAccountBanner } from "@/components/auth/SuspendedAccountBanner";
import { createClient } from "@/lib/supabase/server";

interface MiCuentaPageProps {
  searchParams: Promise<{
    tab?: string;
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
  }>;
}

function normalizeView(raw?: string): AccountViewKey | "buscar" {
  if (
    raw === "inicio" ||
    raw === "bicicletas" ||
    raw === "reservas" ||
    raw === "historial" ||
    raw === "buscar"
  ) {
    return raw;
  }
  return "inicio";
}

function buildSearchQueryFromParams(
  params: Awaited<MiCuentaPageProps["searchParams"]>
): string {
  const sp = new URLSearchParams();
  if (params.servicio) sp.set("servicio", params.servicio);
  if (params.comuna) sp.set("comuna", params.comuna);
  if (params.ubicacion) sp.set("ubicacion", params.ubicacion);
  if (params.tipo) sp.set("tipo", params.tipo);
  if (params.frenos) sp.set("frenos", params.frenos);
  if (params.transmision) sp.set("transmision", params.transmision);
  if (params.orden) sp.set("orden", params.orden);
  if (params.bici) sp.set("bici", params.bici);
  if (params.pauta) sp.set("pauta", params.pauta);
  if (params.pieza) sp.set("pieza", params.pieza);
  return sp.toString();
}

async function MiCuentaContent({ searchParams }: MiCuentaPageProps) {
  await io();
  const params = await searchParams;
  const initialView = normalizeView(params.tab);
  const initialSearchQuery =
    initialView === "buscar" ? buildSearchQueryFromParams(params) : "";

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    const nextUrl =
      params.tab && initialView !== "inicio"
        ? `/mi-cuenta?tab=${encodeURIComponent(initialView)}`
        : "/mi-cuenta";
    redirect(`/ingresar?next=${encodeURIComponent(nextUrl)}`);
  }

  const [
    { data: profile },
    { data: bikeRows },
    { data: statusRows },
    { data: bookingRows },
    { data: transferRows },
    { data: serviceHistoryRows },
  ] = await Promise.all([
    supabase
      .from("profiles")
      .select(
        "role, full_name, phone, preferred_commune_slug, preferred_notification_channel, avatar_url, is_suspended, suspended_reason"
      )
      .eq("id", user.id)
      .maybeSingle(),
    supabase
      .from("bikes")
      .select(
        "id, nickname, brand, model, bike_type_slug, brake_type, drivetrain_type, photo_path, archived_at, odometer_km, odometer_source, odometer_updated_at, usage_condition, maintenance_started_at, maintenance_baseline_km, equipment_flags, strava_gear_id, created_at"
      )
      .eq("user_id", user.id)
      .order("created_at", { ascending: false }),
    supabase
      .from("bike_component_statuses")
      .select(
        "id, bike_id, component_key, component_label, status, note, workshop_name, checked_at, source, last_serviced_km, last_serviced_at, action_performed, recommended_timeframe"
      )
      .eq("user_id", user.id),
    supabase
      .from("bookings")
      .select(
        "id, booking_code, guest_token, service_label, price_clp, estimated_delivery, scheduled_date, scheduled_time, scheduled_at, bike_id, bike_brand, bike_model, bike_type_slug, status, reschedule_count, pickup_qr_code, cancellation_refund_pct, workshops(name, commune_slug, address)"
      )
      .eq("user_id", user.id)
      .order("scheduled_at", { ascending: false }),
    supabase.rpc("get_my_pending_bike_transfers"),
    supabase.rpc("get_my_bikes_service_history"),
  ]);

  if (profile?.is_suspended) {
    return (
      <div className="min-h-dvh bg-[#F7FBFE] px-4 py-12 sm:px-6">
        <div className="mx-auto max-w-2xl space-y-4">
          <Link
            href="/"
            className="inline-flex text-sm font-semibold text-[#0077B6] hover:text-[#023E8A]"
          >
            Volver al inicio
          </Link>
          <SuspendedAccountBanner reason={profile.suspended_reason} />
        </div>
      </div>
    );
  }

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

  const pendingTransfers = (Array.isArray(transferRows) ? transferRows : []).map(
    (row) => ({
      id: Number(row.id),
      direction:
        row.direction === "incoming"
          ? ("incoming" as const)
          : ("outgoing" as const),
      bike_id: Number(row.bike_id),
      to_email: String(row.to_email ?? ""),
      message: row.message ?? null,
      expires_at: String(row.expires_at),
      created_at: String(row.created_at),
      sender_name: String(row.sender_name ?? "Un ciclista de icibici"),
      bike_nickname: row.bike_nickname ?? null,
      bike_brand: String(row.bike_brand ?? ""),
      bike_model: row.bike_model ?? null,
      bike_type_slug: String(row.bike_type_slug ?? "urbana"),
      bike_brake_type: String(row.bike_brake_type ?? "no_se"),
      bike_drivetrain_type: String(row.bike_drivetrain_type ?? "no_se"),
      bike_photo_path: row.bike_photo_path ?? null,
      completed_services_count: Number(row.completed_services_count ?? 0),
    })
  );

  const bikeServiceHistory = (
    Array.isArray(serviceHistoryRows) ? serviceHistoryRows : []
  ).map((row) => ({
    booking_id: Number(row.booking_id),
    bike_id: Number(row.bike_id),
    service_label: String(row.service_label ?? ""),
    scheduled_date: String(row.scheduled_date ?? ""),
    completed_at: row.completed_at ?? null,
    workshop_name: String(row.workshop_name ?? "Taller icibici"),
    workshop_commune_slug: String(row.workshop_commune_slug ?? ""),
    mechanic_notes: row.mechanic_notes ?? null,
    is_previous_owner: Boolean(row.is_previous_owner),
    component_reports: Array.isArray(row.component_reports)
      ? row.component_reports.flatMap((item) => {
          if (!item || typeof item !== "object" || Array.isArray(item)) {
            return [];
          }
          const rec = item as Record<string, unknown>;
          return [
            {
              component_label: String(rec.component_label ?? ""),
              status: String(rec.status ?? "bien"),
              note: typeof rec.note === "string" ? rec.note : null,
            },
          ];
        })
      : [],
  }));

  return (
    <CyclistDashboardShell
      initialView={initialView}
      initialSearchQuery={initialSearchQuery}
      initialTaller={params.taller}
      user={{
        id: user.id,
        email: user.email ?? "",
        fullName: profile?.full_name || metaName || "",
        phone: profile?.phone || metaPhone || null,
        preferredCommuneSlug: profile?.preferred_commune_slug ?? null,
        preferredNotificationChannel:
          profile?.preferred_notification_channel ?? "email",
        avatarUrl: profile?.avatar_url || metaAvatar || null,
        role: profile?.role ?? "cyclist",
      }}
      bikes={(bikeRows ?? []).map((b) => ({
        ...b,
        equipment_flags:
          b.equipment_flags &&
          typeof b.equipment_flags === "object" &&
          !Array.isArray(b.equipment_flags)
            ? (b.equipment_flags as Record<string, unknown>)
            : {},
      }))}
      componentStatuses={statusRows ?? []}
      bookings={bookings}
      pendingTransfers={pendingTransfers}
      bikeServiceHistory={bikeServiceHistory}
    />
  );
}

export default function MiCuentaPage({ searchParams }: MiCuentaPageProps) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-dvh items-center justify-center bg-[#F7FBFE] px-4">
          <div className="w-full max-w-md rounded-3xl border border-[#ADE8F4] bg-white p-8 text-center text-sm text-[#4A5872] shadow-[0_12px_36px_rgba(2,62,138,0.06)]">
            Cargando tu cuenta...
          </div>
        </div>
      }
    >
      <MiCuentaContent searchParams={searchParams} />
    </Suspense>
  );
}
