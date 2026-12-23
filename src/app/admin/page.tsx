import { Suspense } from "react";
import { io } from "next/cache";
import Link from "next/link";
import { redirect } from "next/navigation";
import { SuspendedAccountBanner } from "@/components/auth/SuspendedAccountBanner";
import { SuperadminDashboardClient } from "@/components/admin/SuperadminDashboardClient";
import type { ProfileDrawerUser } from "@/components/perfil/ProfileDrawer";
import type {
  AdminAuditLogItem,
  AdminBikeItem,
  AdminBookingItem,
  AdminCouponItem,
  AdminDashboardMetrics,
  AdminPeriodMetrics,
  AdminReviewItem,
  AdminTabKey,
  AdminUserItem,
  AdminWorkshopItem,
  AdminWorkshopOpeningDay,
} from "@/components/admin/types";
import { buttonVariants } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/server";
import { cn } from "@/lib/utils";

interface AdminPageProps {
  searchParams: Promise<{
    tab?: string;
  }>;
}

function normalizeTab(raw?: string): AdminTabKey {
  if (raw === "clientes") {
    return "ciclistas";
  }
  if (
    raw === "resumen" ||
    raw === "talleres" ||
    raw === "ciclistas" ||
    raw === "equipo" ||
    raw === "reservas" ||
    raw === "cupones" ||
    raw === "resenas" ||
    raw === "auditoria"
  ) {
    return raw;
  }
  return "resumen";
}

function parseOpeningHours(
  raw: unknown
): Record<string, AdminWorkshopOpeningDay> | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return null;
  }
  return raw as Record<string, AdminWorkshopOpeningDay>;
}

const EMPTY_PERIOD_METRICS: AdminPeriodMetrics = {
  total_bookings: 0,
  paid_bookings: 0,
  active_bookings: 0,
  completed_bookings: 0,
  cancelled_bookings: 0,
  gmv_clp: 0,
  discounts_clp: 0,
  commissions_clp: 0,
  by_workshop: [],
};

function normalizePeriodMetrics(raw: unknown): AdminPeriodMetrics {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return EMPTY_PERIOD_METRICS;
  }
  const obj = raw as Partial<AdminPeriodMetrics>;
  return {
    total_bookings: Number(obj.total_bookings ?? 0),
    paid_bookings: Number(obj.paid_bookings ?? 0),
    active_bookings: Number(obj.active_bookings ?? 0),
    completed_bookings: Number(obj.completed_bookings ?? 0),
    cancelled_bookings: Number(obj.cancelled_bookings ?? 0),
    gmv_clp: Number(obj.gmv_clp ?? 0),
    discounts_clp: Number(obj.discounts_clp ?? 0),
    commissions_clp: Number(obj.commissions_clp ?? 0),
    by_workshop: Array.isArray(obj.by_workshop)
      ? obj.by_workshop.map((w) => ({
          workshop_id: Number(w.workshop_id),
          workshop_name: String(w.workshop_name ?? "Taller"),
          commune_slug: String(w.commune_slug ?? ""),
          commission_rate_pct: Number(w.commission_rate_pct ?? 0),
          total_bookings: Number(w.total_bookings ?? 0),
          paid_bookings: Number(w.paid_bookings ?? 0),
          completed_bookings: Number(w.completed_bookings ?? 0),
          gmv_clp: Number(w.gmv_clp ?? 0),
          discounts_clp: Number(w.discounts_clp ?? 0),
          commissions_clp: Number(w.commissions_clp ?? 0),
        }))
      : [],
  };
}

function normalizeDashboardMetrics(raw: unknown): AdminDashboardMetrics {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return {
      month: EMPTY_PERIOD_METRICS,
      last_30d: EMPTY_PERIOD_METRICS,
      all_time: EMPTY_PERIOD_METRICS,
    };
  }
  const obj = raw as Partial<Record<"month" | "last_30d" | "all_time", unknown>>;
  return {
    month: normalizePeriodMetrics(obj.month),
    last_30d: normalizePeriodMetrics(obj.last_30d),
    all_time: normalizePeriodMetrics(obj.all_time),
  };
}

async function AdminDashboardContent({ searchParams }: AdminPageProps) {
  await io();
  const params = await searchParams;
  const initialTab = normalizeTab(params.tab);

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect(`/ingresar?next=${encodeURIComponent(`/admin?tab=${initialTab}`)}`);
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select(
      "role, full_name, phone, preferred_commune_slug, preferred_notification_channel, avatar_url, is_suspended, suspended_reason"
    )
    .eq("id", user.id)
    .maybeSingle();

  if (profile?.is_suspended) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-[#F7FBFE] p-6">
        <div className="w-full max-w-xl">
          <SuspendedAccountBanner reason={profile.suspended_reason} />
        </div>
      </div>
    );
  }

  if (profile?.role !== "admin") {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-[#F7FBFE] p-6">
        <div className="w-full max-w-md rounded-3xl bg-white p-10 text-center shadow-[0_12px_32px_rgba(2,62,138,0.08)] space-y-4">
          <h1 className="text-2xl font-extrabold text-[#023E8A]">
            Acceso restringido
          </h1>
          <p className="mx-auto text-sm text-[#4A5872]">
            Esta sección es exclusiva para el equipo administrador de icibici.
          </p>
          <Link
            href="/mi-cuenta"
            className={cn(buttonVariants({ variant: "primary", size: "md" }))}
          >
            Volver a Mi cuenta
          </Link>
        </div>
      </div>
    );
  }

  const [
    { data: workshopRows },
    { data: userRows },
    { data: bikeRows },
    { data: bookingRows },
    { data: couponRows },
    { data: reviewRows },
    { data: auditRows },
    { data: metricsRaw },
  ] = await Promise.all([
    supabase
      .from("workshops")
      .select(
        `
        id,
        slug,
        owner_id,
        name,
        commune_slug,
        address,
        phone,
        description,
        photo_path,
        status,
        rejection_reason,
        supported_bike_types,
        supported_brakes,
        supported_drivetrains,
        all_brands,
        supported_brands,
        authorized_brands,
        opening_hours,
        mp_connected,
        mp_live_mode,
        max_daily_bikes,
        min_advance_hours,
        rating_avg,
        review_count,
        commission_rate_pct,
        is_featured,
        created_at,
        workshop_services(service_slug, price_clp, estimated_delivery, includes_description, active, is_custom, custom_label, custom_category)
      `
      )
      .order("created_at", { ascending: false }),
    supabase.rpc("admin_list_users"),
    supabase
      .from("bikes")
      .select(
        "id, user_id, nickname, brand, model, bike_type_slug, odometer_km, usage_condition, archived_at"
      )
      .order("created_at", { ascending: false }),
    supabase
      .from("bookings")
      .select(
        `
        id,
        user_id,
        booking_code,
        workshop_id,
        service_label,
        original_price_clp,
        discount_clp,
        coupon_code,
        price_clp,
        platform_fee_clp,
        scheduled_date,
        scheduled_time,
        customer_name,
        customer_email,
        customer_phone,
        bike_brand,
        bike_model,
        bike_type_slug,
        status,
        payment_status,
        pickup_qr_code,
        mechanic_notes,
        admin_notes,
        created_at,
        workshops(name)
      `
      )
      .order("created_at", { ascending: false })
      .limit(200),
    supabase
      .from("coupons")
      .select(
        "id, code, description, discount_type, discount_value, min_booking_clp, max_uses, uses_count, workshop_id, active, requires_auth, first_booking_only, expires_at, created_at"
      )
      .order("created_at", { ascending: false }),
    supabase
      .from("workshop_reviews")
      .select(
        `
        id,
        booking_id,
        workshop_id,
        reviewer_name,
        punctuality,
        response_time,
        work_quality,
        kindness,
        trust,
        overall_rating,
        comment,
        is_hidden,
        hidden_reason,
        created_at,
        workshops(name)
      `
      )
      .order("created_at", { ascending: false })
      .limit(200),
    supabase
      .from("admin_audit_logs")
      .select("id, admin_email, action, entity_type, entity_id, summary, created_at")
      .order("created_at", { ascending: false })
      .limit(100),
    supabase.rpc("admin_dashboard_metrics"),
  ]);

  const workshops: AdminWorkshopItem[] = (workshopRows ?? []).map((row) => ({
    id: row.id,
    slug: row.slug,
    owner_id: row.owner_id,
    name: row.name,
    commune_slug: row.commune_slug,
    address: row.address,
    phone: row.phone,
    description: row.description,
    photo_path: row.photo_path,
    status: row.status,
    rejection_reason: row.rejection_reason,
    supported_bike_types: row.supported_bike_types ?? [],
    supported_brakes: row.supported_brakes ?? [],
    supported_drivetrains: row.supported_drivetrains ?? [],
    all_brands: Boolean(row.all_brands),
    supported_brands: row.supported_brands ?? [],
    authorized_brands: row.authorized_brands ?? [],
    opening_hours: parseOpeningHours(row.opening_hours),
    mp_connected: Boolean(row.mp_connected),
    mp_live_mode: Boolean(row.mp_live_mode),
    max_daily_bikes: Number(row.max_daily_bikes ?? 0),
    min_advance_hours: Number(row.min_advance_hours ?? 0),
    rating_avg: Number(row.rating_avg),
    review_count: row.review_count,
    commission_rate_pct: Number(row.commission_rate_pct),
    is_featured: Boolean(row.is_featured),
    created_at: row.created_at,
    services: Array.isArray(row.workshop_services)
      ? row.workshop_services.map((s) => ({
          service_slug: s.service_slug,
          price_clp: Number(s.price_clp),
          estimated_delivery: s.estimated_delivery ?? null,
          includes_description: s.includes_description ?? null,
          active: Boolean(s.active),
          is_custom: Boolean(s.is_custom),
          custom_label: s.custom_label ?? null,
          custom_category: s.custom_category ?? null,
        }))
      : [],
  }));

  const users: AdminUserItem[] = (userRows ?? []).map((u) => ({
    id: u.id,
    email: u.email ?? "",
    full_name: u.full_name ?? "",
    phone: u.phone,
    role: u.role === "admin" || u.role === "workshop" ? u.role : "cyclist",
    preferred_commune_slug: u.preferred_commune_slug,
    is_suspended: Boolean(u.is_suspended),
    suspended_reason: u.suspended_reason,
    suspended_at: u.suspended_at,
    created_at: u.created_at,
    bikes_count: Number(u.bikes_count ?? 0),
    bookings_count: Number(u.bookings_count ?? 0),
    total_spent_clp: Number(u.total_spent_clp ?? 0),
    workshop_name: u.workshop_name,
    workshop_status: u.workshop_status,
  }));

  const bikes: AdminBikeItem[] = (bikeRows ?? []).map((b) => ({
    id: b.id,
    user_id: b.user_id,
    nickname: b.nickname,
    brand: b.brand,
    model: b.model,
    bike_type_slug: b.bike_type_slug,
    odometer_km: Number(b.odometer_km ?? 0),
    usage_condition: b.usage_condition ?? "normal",
    archived_at: b.archived_at,
  }));

  const bookings: AdminBookingItem[] = (bookingRows ?? []).map((row) => {
    const w = Array.isArray(row.workshops) ? row.workshops[0] : row.workshops;
    return {
      id: row.id,
      user_id: row.user_id ?? null,
      booking_code: row.booking_code,
      workshop_id: row.workshop_id,
      workshop_name: w?.name ?? "Taller",
      service_label: row.service_label,
      original_price_clp: Number(row.original_price_clp ?? row.price_clp),
      discount_clp: Number(row.discount_clp ?? 0),
      coupon_code: row.coupon_code,
      price_clp: Number(row.price_clp),
      platform_fee_clp: Number(row.platform_fee_clp ?? 0),
      scheduled_date: row.scheduled_date,
      scheduled_time: row.scheduled_time,
      customer_name: row.customer_name,
      customer_email: row.customer_email,
      customer_phone: row.customer_phone,
      bike_brand: row.bike_brand,
      bike_model: row.bike_model,
      bike_type_slug: row.bike_type_slug,
      status: row.status,
      payment_status: row.payment_status,
      pickup_qr_code: row.pickup_qr_code,
      mechanic_notes: row.mechanic_notes,
      admin_notes: row.admin_notes,
      created_at: row.created_at,
    };
  });

  const coupons: AdminCouponItem[] = (couponRows ?? []).map((c) => ({
    id: c.id,
    code: c.code,
    description: c.description,
    discount_type: c.discount_type === "fixed_clp" ? "fixed_clp" : "percentage",
    discount_value: Number(c.discount_value),
    min_booking_clp: Number(c.min_booking_clp),
    max_uses: c.max_uses,
    uses_count: Number(c.uses_count),
    workshop_id: c.workshop_id,
    active: Boolean(c.active),
    requires_auth: Boolean(c.requires_auth),
    first_booking_only: Boolean(c.first_booking_only),
    expires_at: c.expires_at,
    created_at: c.created_at,
  }));

  const reviews: AdminReviewItem[] = (reviewRows ?? []).map((r) => {
    const w = Array.isArray(r.workshops) ? r.workshops[0] : r.workshops;
    return {
      id: r.id,
      booking_id: r.booking_id,
      workshop_id: r.workshop_id,
      workshop_name: w?.name ?? "Taller",
      reviewer_name: r.reviewer_name,
      punctuality: Number(r.punctuality),
      response_time: Number(r.response_time),
      work_quality: Number(r.work_quality),
      kindness: Number(r.kindness),
      trust: Number(r.trust),
      overall_rating: Number(r.overall_rating),
      comment: r.comment,
      is_hidden: Boolean(r.is_hidden),
      hidden_reason: r.hidden_reason,
      created_at: r.created_at,
    };
  });

  const auditLogs: AdminAuditLogItem[] = (auditRows ?? []).map((a) => ({
    id: a.id,
    admin_email: a.admin_email,
    action: a.action,
    entity_type: a.entity_type,
    entity_id: a.entity_id,
    summary: a.summary,
    created_at: a.created_at,
  }));

  const profileUser: ProfileDrawerUser = {
    id: user.id,
    email: user.email ?? "admin@icibici.cl",
    fullName: profile.full_name ?? "",
    phone: profile.phone ?? null,
    preferredCommuneSlug: profile.preferred_commune_slug ?? null,
    preferredNotificationChannel:
      profile.preferred_notification_channel ?? "email",
    avatarUrl: profile.avatar_url ?? null,
    role: profile.role,
  };

  const metrics = normalizeDashboardMetrics(metricsRaw);

  return (
    <SuperadminDashboardClient
      initialTab={initialTab}
      user={profileUser}
      currentAdminId={user.id}
      metrics={metrics}
      workshops={workshops}
      users={users}
      bikes={bikes}
      bookings={bookings}
      coupons={coupons}
      reviews={reviews}
      auditLogs={auditLogs}
    />
  );
}

export default function AdminPage({ searchParams }: AdminPageProps) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-dvh items-center justify-center bg-[#F7FBFE] p-6">
          <div className="rounded-3xl bg-white px-8 py-6 text-sm font-medium text-[#4A5872] shadow-[0_10px_28px_rgba(2,62,138,0.06)]">
            Cargando centro de control Superadmin...
          </div>
        </div>
      }
    >
      <AdminDashboardContent searchParams={searchParams} />
    </Suspense>
  );
}
