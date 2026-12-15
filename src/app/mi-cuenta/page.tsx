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
  }>;
}

function normalizeView(raw?: string): AccountViewKey {
  if (
    raw === "inicio" ||
    raw === "bicicletas" ||
    raw === "reservas" ||
    raw === "historial"
  ) {
    return raw;
  }
  return "inicio";
}

async function MiCuentaContent({ searchParams }: MiCuentaPageProps) {
  await io();
  const params = await searchParams;
  const initialView = normalizeView(params.tab);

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

  return (
    <CyclistDashboardShell
      initialView={initialView}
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
      bikes={bikeRows ?? []}
      componentStatuses={statusRows ?? []}
      bookings={bookings}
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
