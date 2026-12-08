import { Suspense } from "react";
import { io } from "next/cache";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { SuspendedAccountBanner } from "@/components/auth/SuspendedAccountBanner";
import { SuperadminDashboardClient } from "@/components/admin/SuperadminDashboardClient";
import type {
  AdminAuditLogItem,
  AdminBikeItem,
  AdminBookingItem,
  AdminCouponItem,
  AdminReviewItem,
  AdminTabKey,
  AdminUserItem,
  AdminWorkshopItem,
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
  if (
    raw === "resumen" ||
    raw === "talleres" ||
    raw === "clientes" ||
    raw === "reservas" ||
    raw === "cupones" ||
    raw === "resenas" ||
    raw === "auditoria"
  ) {
    return raw;
  }
  return "resumen";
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
    .select("role, is_suspended, suspended_reason")
    .eq("id", user.id)
    .maybeSingle();

  if (profile?.is_suspended) {
    return <SuspendedAccountBanner reason={profile.suspended_reason} />;
  }

  if (profile?.role !== "admin") {
    return (
      <div className="rounded-3xl border border-[#ADE8F4] bg-white p-10 text-center space-y-4">
        <h1 className="text-2xl font-extrabold text-[#023E8A]">
          Acceso restringido
        </h1>
        <p className="mx-auto max-w-md text-sm text-[#4A5872]">
          Esta sección es exclusiva para el equipo administrador de icibici.
        </p>
        <Link
          href="/mi-cuenta"
          className={cn(buttonVariants({ variant: "primary", size: "md" }))}
        >
          Volver a Mi cuenta
        </Link>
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
        status,
        rejection_reason,
        supported_bike_types,
        rating_avg,
        review_count,
        commission_rate_pct,
        is_featured,
        created_at,
        workshop_services(service_slug, price_clp, active)
      `
      )
      .order("created_at", { ascending: false }),
    supabase.rpc("admin_list_users"),
    supabase
      .from("bikes")
      .select("id, user_id, nickname, brand, model, bike_type_slug, archived_at")
      .order("created_at", { ascending: false }),
    supabase
      .from("bookings")
      .select(
        `
        id,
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
        "id, code, description, discount_type, discount_value, min_booking_clp, max_uses, uses_count, workshop_id, active, expires_at, created_at"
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
  ]);

  const workshops: AdminWorkshopItem[] = (workshopRows ?? []).map((row) => ({
    id: row.id,
    slug: row.slug,
    owner_id: row.owner_id,
    name: row.name,
    commune_slug: row.commune_slug,
    address: row.address,
    phone: row.phone,
    status: row.status,
    rejection_reason: row.rejection_reason,
    supported_bike_types: row.supported_bike_types,
    rating_avg: Number(row.rating_avg),
    review_count: row.review_count,
    commission_rate_pct: Number(row.commission_rate_pct),
    is_featured: Boolean(row.is_featured),
    created_at: row.created_at,
    services: Array.isArray(row.workshop_services) ? row.workshop_services : [],
  }));

  const users: AdminUserItem[] = (userRows ?? []).map((u) => ({
    id: u.id,
    email: u.email ?? "",
    full_name: u.full_name ?? "",
    phone: u.phone,
    role:
      u.role === "admin" || u.role === "workshop" ? u.role : "cyclist",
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
    archived_at: b.archived_at,
  }));

  const bookings: AdminBookingItem[] = (bookingRows ?? []).map((row) => {
    const w = Array.isArray(row.workshops) ? row.workshops[0] : row.workshops;
    return {
      id: row.id,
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

  return (
    <SuperadminDashboardClient
      initialTab={initialTab}
      currentAdminId={user.id}
      currentAdminEmail={user.email ?? "admin@icibici.cl"}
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
    <div className="flex min-h-screen flex-col bg-[#F7FBFE]">
      <Navbar />
      <main className="flex-1 py-8 sm:py-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Suspense
            fallback={
              <div className="rounded-3xl border border-[#ADE8F4] bg-white p-8 text-sm text-[#4A5872]">
                Cargando centro de control Superadmin...
              </div>
            }
          >
            <AdminDashboardContent searchParams={searchParams} />
          </Suspense>
        </div>
      </main>
      <Footer />
    </div>
  );
}
