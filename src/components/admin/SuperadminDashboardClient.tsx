"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, CheckCircle2 } from "lucide-react";
import { AdminAppFrame } from "@/components/admin/AdminAppFrame";
import { AdminOverviewSection } from "@/components/admin/AdminOverviewSection";
import { AdminWorkshopsSection } from "@/components/admin/AdminWorkshopsSection";
import { AdminCyclistsSection } from "@/components/admin/AdminCyclistsSection";
import { AdminTeamSection } from "@/components/admin/AdminTeamSection";
import { AdminBookingsSection } from "@/components/admin/AdminBookingsSection";
import { AdminCouponsSection } from "@/components/admin/AdminCouponsSection";
import { AdminReviewsSection } from "@/components/admin/AdminReviewsSection";
import { AdminAuditSection } from "@/components/admin/AdminAuditSection";
import type { ProfileDrawerUser } from "@/components/perfil/ProfileDrawer";
import type {
  AdminActionFeedback,
  AdminAuditLogItem,
  AdminBikeItem,
  AdminBookingItem,
  AdminCouponItem,
  AdminDashboardMetrics,
  AdminReviewItem,
  AdminTabKey,
  AdminUserItem,
  AdminWorkshopItem,
} from "@/components/admin/types";
import { ACTIVE_BOOKING_STATUSES } from "@/lib/bookings";

interface SuperadminDashboardClientProps {
  initialTab: AdminTabKey;
  user: ProfileDrawerUser;
  currentAdminId: string;
  metrics: AdminDashboardMetrics;
  workshops: AdminWorkshopItem[];
  users: AdminUserItem[];
  bikes: AdminBikeItem[];
  bookings: AdminBookingItem[];
  coupons: AdminCouponItem[];
  reviews: AdminReviewItem[];
  auditLogs: AdminAuditLogItem[];
}

const SECTION_META: Record<
  AdminTabKey,
  { title: string; subtitle: string }
> = {
  resumen: {
    title: "Centro de Control Superadmin",
    subtitle:
      "Visión financiera exacta por período, rendimiento por taller, red y actividad reciente.",
  },
  talleres: {
    title: "Talleres y postulaciones",
    subtitle:
      "Revisa solicitudes pendientes, edita fichas básicas, ajusta comisiones % y gestiona visibilidad.",
  },
  ciclistas: {
    title: "Ciclistas",
    subtitle:
      "Catálogo paginado de clientes ciclistas, sus bicicletas, reservas recientes y moderación.",
  },
  equipo: {
    title: "Equipo icibici",
    subtitle:
      "Gestiona los administradores de la plataforma y las cuentas de responsables de taller.",
  },
  reservas: {
    title: "Reservas globales",
    subtitle:
      "Supervisa todas las reservas, consulta logs de Mercado Pago y correos, e interviene casos de soporte.",
  },
  cupones: {
    title: "Cupones y promociones",
    subtitle:
      "Crea descuentos globales o por taller con reglas de primera reserva y cuenta registrada.",
  },
  resenas: {
    title: "Moderación de reseñas",
    subtitle:
      "Detecta evaluaciones bajas, revisa las 5 dimensiones y oculta o restaura comentarios.",
  },
  auditoria: {
    title: "Registro de auditoría",
    subtitle:
      "Trazabilidad cronológica de todas las decisiones ejecutadas por el equipo administrador.",
  },
};

export function SuperadminDashboardClient({
  initialTab,
  user,
  currentAdminId,
  metrics,
  workshops,
  users,
  bikes,
  bookings,
  coupons,
  reviews,
  auditLogs,
}: SuperadminDashboardClientProps) {
  const router = useRouter();
  const [activeTab, setActiveTab] = React.useState<AdminTabKey>(initialTab);
  const [feedback, setFeedback] = React.useState<AdminActionFeedback>({});
  const [bookingSearchJump, setBookingSearchJump] = React.useState<{
    query: string;
    nonce: number;
  }>({ query: "", nonce: 0 });

  const counts = React.useMemo(
    () => ({
      pendingWorkshops: workshops.filter((w) => w.status === "pending").length,
      cyclists: users.filter((u) => u.role === "cyclist").length,
      admins: users.filter((u) => u.role === "admin").length,
      activeBookings: bookings.filter((b) =>
        ACTIVE_BOOKING_STATUSES.has(b.status)
      ).length,
      activeCoupons: coupons.filter((c) => c.active).length,
      reviews: reviews.length,
    }),
    [workshops, users, bookings, coupons, reviews]
  );

  function selectTab(nextTab: AdminTabKey) {
    setActiveTab(nextTab);
    setFeedback({});
    if (nextTab !== "reservas") {
      setBookingSearchJump((prev) =>
        prev.query ? { query: "", nonce: prev.nonce + 1 } : prev
      );
    }
    if (typeof window !== "undefined") {
      const url = new URL(window.location.href);
      url.searchParams.set("tab", nextTab);
      window.history.replaceState(null, "", url.toString());
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }

  function jumpToBookings(query: string) {
    setBookingSearchJump((prev) => ({ query, nonce: prev.nonce + 1 }));
    setActiveTab("reservas");
    setFeedback({});
    if (typeof window !== "undefined") {
      const url = new URL(window.location.href);
      url.searchParams.set("tab", "reservas");
      window.history.replaceState(null, "", url.toString());
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }

  const meta = SECTION_META[activeTab];

  return (
    <AdminAppFrame
      activeView={activeTab}
      user={user}
      counts={counts}
      onSelectView={selectTab}
      onProfileUpdated={() => router.refresh()}
    >
      <header className="space-y-1">
        <h1 className="text-2xl font-extrabold tracking-tight text-[#023E8A] sm:text-3xl">
          {meta.title}
        </h1>
        <p className="text-sm text-[#4A5872]">{meta.subtitle}</p>
      </header>

      {feedback.error && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-2xl bg-rose-50 p-4 text-sm font-medium text-rose-900 shadow-[0_8px_20px_rgba(190,18,60,0.08)]"
        >
          <AlertCircle
            className="mt-0.5 h-5 w-5 shrink-0 text-rose-600"
            aria-hidden="true"
          />
          <span>{feedback.error}</span>
        </div>
      )}

      {feedback.success && (
        <div className="flex items-center gap-2.5 rounded-2xl bg-emerald-50 p-4 text-sm font-medium text-emerald-900 shadow-[0_8px_20px_rgba(5,150,105,0.08)]">
          <CheckCircle2
            className="h-4 w-4 shrink-0 text-emerald-600"
            aria-hidden="true"
          />
          <span>{feedback.success}</span>
        </div>
      )}

      {activeTab === "resumen" && (
        <AdminOverviewSection
          metrics={metrics}
          workshops={workshops}
          users={users}
          bookings={bookings}
          coupons={coupons}
          reviews={reviews}
          auditLogs={auditLogs}
          onNavigateTab={selectTab}
        />
      )}

      {activeTab === "talleres" && (
        <AdminWorkshopsSection
          workshops={workshops}
          users={users}
          bookings={bookings}
          onInspectBookings={jumpToBookings}
          onFeedback={setFeedback}
          onRefresh={() => router.refresh()}
        />
      )}

      {activeTab === "ciclistas" && (
        <AdminCyclistsSection
          users={users}
          bikes={bikes}
          bookings={bookings}
          onInspectBookings={jumpToBookings}
          onFeedback={setFeedback}
          onRefresh={() => router.refresh()}
        />
      )}

      {activeTab === "equipo" && (
        <AdminTeamSection
          users={users}
          bookings={bookings}
          currentAdminId={currentAdminId}
          onInspectBookings={jumpToBookings}
          onFeedback={setFeedback}
          onRefresh={() => router.refresh()}
        />
      )}

      {activeTab === "reservas" && (
        <AdminBookingsSection
          key={bookingSearchJump.nonce}
          initialSearch={bookingSearchJump.query}
          bookings={bookings}
          onFeedback={setFeedback}
          onRefresh={() => router.refresh()}
        />
      )}

      {activeTab === "cupones" && (
        <AdminCouponsSection
          coupons={coupons}
          workshops={workshops}
          onFeedback={setFeedback}
          onRefresh={() => router.refresh()}
        />
      )}

      {activeTab === "resenas" && (
        <AdminReviewsSection
          reviews={reviews}
          onInspectBookings={jumpToBookings}
          onFeedback={setFeedback}
          onRefresh={() => router.refresh()}
        />
      )}

      {activeTab === "auditoria" && <AdminAuditSection logs={auditLogs} />}
    </AdminAppFrame>
  );
}
