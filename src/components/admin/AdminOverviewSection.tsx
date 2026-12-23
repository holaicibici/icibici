"use client";

import {
  AlertTriangle,
  ArrowRight,
  CalendarCheck,
  Coins,
  ShieldCheck,
  Store,
  Tag,
  TrendingUp,
  Users,
} from "lucide-react";
import { formatClp } from "@/lib/catalog";
import {
  ACTIVE_BOOKING_STATUSES,
  BOOKING_STATUS_META,
  formatBookingDate,
  formatBookingTime,
  type BookingStatus,
} from "@/lib/bookings";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type {
  AdminAuditLogItem,
  AdminBookingItem,
  AdminCouponItem,
  AdminReviewItem,
  AdminTabKey,
  AdminUserItem,
  AdminWorkshopItem,
} from "@/components/admin/types";

interface AdminOverviewSectionProps {
  workshops: AdminWorkshopItem[];
  users: AdminUserItem[];
  bookings: AdminBookingItem[];
  coupons: AdminCouponItem[];
  reviews: AdminReviewItem[];
  auditLogs: AdminAuditLogItem[];
  onNavigateTab: (tab: AdminTabKey) => void;
}

export function AdminOverviewSection({
  workshops,
  users,
  bookings,
  coupons,
  reviews,
  auditLogs,
  onNavigateTab,
}: AdminOverviewSectionProps) {
  const paidBookings = bookings.filter((b) => b.payment_status !== "refunded");
  const gmvClp = paidBookings.reduce((sum, b) => sum + b.price_clp, 0);
  const commissionsClp = paidBookings.reduce(
    (sum, b) => sum + b.platform_fee_clp,
    0
  );
  const discountsClp = paidBookings.reduce((sum, b) => sum + b.discount_clp, 0);

  const pendingWorkshops = workshops.filter((w) => w.status === "pending");
  const approvedWorkshops = workshops.filter((w) => w.status === "approved");
  const featuredWorkshops = approvedWorkshops.filter((w) => w.is_featured);

  const activeBookingsCount = bookings.filter((b) =>
    ACTIVE_BOOKING_STATUSES.has(b.status)
  ).length;
  const completedBookingsCount = bookings.filter(
    (b) => b.status === "completed"
  ).length;

  const suspendedUsersCount = users.filter((u) => u.is_suspended).length;
  const cyclistsCount = users.filter((u) => u.role === "cyclist").length;
  const workshopOwnersCount = users.filter((u) => u.role === "workshop").length;
  const adminsCount = users.filter((u) => u.role === "admin").length;
  const activeCouponsCount = coupons.filter((c) => c.active).length;
  const hiddenReviewsCount = reviews.filter((r) => r.is_hidden).length;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <div className="rounded-3xl bg-white p-5 shadow-[0_10px_28px_rgba(2,62,138,0.06)]">
          <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wide text-[#0077B6]">
            <span>GMV reservas vigentes</span>
            <TrendingUp className="h-4 w-4" aria-hidden="true" />
          </div>
          <p className="mt-2 font-[family-name:var(--font-display)] text-3xl font-extrabold text-[#023E8A] tabular-nums">
            {formatClp(gmvClp)}
          </p>
          <p className="mt-1 text-xs text-[#4A5872]">
            {paidBookings.length} reservas cobradas · Descuentos: {formatClp(discountsClp)}
          </p>
        </div>

        <div className="rounded-3xl bg-white p-5 shadow-[0_10px_28px_rgba(2,62,138,0.06)]">
          <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wide text-[#0077B6]">
            <span>Comisiones plataforma</span>
            <Coins className="h-4 w-4" aria-hidden="true" />
          </div>
          <p className="mt-2 font-[family-name:var(--font-display)] text-3xl font-extrabold text-[#023E8A] tabular-nums">
            {formatClp(commissionsClp)}
          </p>
          <p className="mt-1 text-xs text-[#4A5872]">
            Calculado según % por taller al momento de reservar
          </p>
        </div>

        <div className="rounded-3xl bg-white p-5 shadow-[0_10px_28px_rgba(2,62,138,0.06)]">
          <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wide text-[#0077B6]">
            <span>Talleres en red</span>
            <Store className="h-4 w-4" aria-hidden="true" />
          </div>
          <p className="mt-2 font-[family-name:var(--font-display)] text-3xl font-extrabold text-[#023E8A] tabular-nums">
            {approvedWorkshops.length}
            <span className="ml-2 text-base font-semibold text-[#4A5872]">
              publicados
            </span>
          </p>
          <p className="mt-1 text-xs text-[#4A5872]">
            {pendingWorkshops.length} pendientes · {featuredWorkshops.length} destacados
          </p>
        </div>

        <div className="rounded-3xl bg-white p-5 shadow-[0_10px_28px_rgba(2,62,138,0.06)]">
          <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wide text-[#0077B6]">
            <span>Ciclistas y equipo</span>
            <Users className="h-4 w-4" aria-hidden="true" />
          </div>
          <p className="mt-2 font-[family-name:var(--font-display)] text-3xl font-extrabold text-[#023E8A] tabular-nums">
            {cyclistsCount}
            <span className="ml-2 text-base font-semibold text-[#4A5872]">
              ciclistas
            </span>
          </p>
          <p className="mt-1 text-xs text-[#4A5872]">
            {workshopOwnersCount} dueños de taller · {adminsCount} admins ·{" "}
            {suspendedUsersCount} suspendidos
          </p>
          <div className="mt-2.5 flex flex-wrap gap-3 text-[11px] font-bold text-[#0077B6]">
            <button
              type="button"
              onClick={() => onNavigateTab("ciclistas")}
              className="hover:underline cursor-pointer"
            >
              Ver ciclistas
            </button>
            <button
              type="button"
              onClick={() => onNavigateTab("equipo")}
              className="hover:underline cursor-pointer"
            >
              Ver equipo icibici
            </button>
          </div>
        </div>

        <div className="rounded-3xl bg-white p-5 shadow-[0_10px_28px_rgba(2,62,138,0.06)]">
          <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wide text-[#0077B6]">
            <span>Reservas globales</span>
            <CalendarCheck className="h-4 w-4" aria-hidden="true" />
          </div>
          <p className="mt-2 font-[family-name:var(--font-display)] text-3xl font-extrabold text-[#023E8A] tabular-nums">
            {bookings.length}
          </p>
          <p className="mt-1 text-xs text-[#4A5872]">
            {activeBookingsCount} activas · {completedBookingsCount} completadas
          </p>
        </div>

        <div className="rounded-3xl bg-white p-5 shadow-[0_10px_28px_rgba(2,62,138,0.06)]">
          <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wide text-[#0077B6]">
            <span>Cupones y reseñas</span>
            <Tag className="h-4 w-4" aria-hidden="true" />
          </div>
          <p className="mt-2 font-[family-name:var(--font-display)] text-3xl font-extrabold text-[#023E8A] tabular-nums">
            {activeCouponsCount}
            <span className="ml-2 text-base font-semibold text-[#4A5872]">
              cupones activos
            </span>
          </p>
          <p className="mt-1 text-xs text-[#4A5872]">
            {reviews.length} reseñas totales · {hiddenReviewsCount} ocultas
          </p>
        </div>
      </div>

      {pendingWorkshops.length > 0 && (
        <div className="flex flex-col justify-between gap-4 rounded-3xl bg-amber-50 p-5 shadow-[0_8px_24px_rgba(180,83,9,0.08)] sm:flex-row sm:items-center">
          <div className="flex items-start gap-3">
            <AlertTriangle
              className="mt-0.5 h-5 w-5 shrink-0 text-amber-700"
              aria-hidden="true"
            />
            <div>
              <h2 className="text-sm font-bold text-amber-950">
                Tienes {pendingWorkshops.length}{" "}
                {pendingWorkshops.length === 1
                  ? "taller pendiente de aprobación"
                  : "talleres pendientes de aprobación"}
              </h2>
              <p className="text-xs text-amber-900">
                Revisa sus datos, tarifas y compatibilidad para habilitarlos en el buscador.
              </p>
            </div>
          </div>
          <Button
            type="button"
            size="sm"
            onClick={() => onNavigateTab("talleres")}
          >
            Revisar talleres
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Button>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <section className="rounded-3xl bg-white p-6 shadow-[0_10px_28px_rgba(2,62,138,0.06)] space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-lg font-bold text-[#023E8A]">
              Últimas reservas
            </h2>
            <button
              type="button"
              onClick={() => onNavigateTab("reservas")}
              className="text-xs font-semibold text-[#0077B6] hover:underline cursor-pointer"
            >
              Ver todas
            </button>
          </div>

          {bookings.length === 0 ? (
            <p className="text-sm text-[#4A5872]">Aún no hay reservas registradas.</p>
          ) : (
            <div className="space-y-3">
              {bookings.slice(0, 5).map((booking) => {
                const statusMeta =
                  BOOKING_STATUS_META[booking.status as BookingStatus] ?? {
                    label: booking.status,
                    variant: "outline" as const,
                  };
                return (
                  <div
                    key={booking.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E6EFF6] bg-[#F7FBFE] px-4 py-3"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-bold text-[#023E8A]">
                          {booking.booking_code}
                        </span>
                        <Badge variant={statusMeta.variant}>
                          {statusMeta.label}
                        </Badge>
                        {booking.coupon_code && (
                          <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-bold text-emerald-800">
                            {booking.coupon_code}
                          </span>
                        )}
                      </div>
                      <p className="mt-1 truncate text-xs text-[#4A5872]">
                        {booking.customer_name} · {booking.workshop_name} ·{" "}
                        {formatBookingDate(booking.scheduled_date)}{" "}
                        {formatBookingTime(booking.scheduled_time)}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-extrabold text-[#023E8A] tabular-nums">
                        {formatClp(booking.price_clp)}
                      </p>
                      <p className="text-[11px] text-[#4A5872] tabular-nums">
                        Comisión: {formatClp(booking.platform_fee_clp)}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <section className="rounded-3xl bg-white p-6 shadow-[0_10px_28px_rgba(2,62,138,0.06)] space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-lg font-bold text-[#023E8A]">
              Actividad administrativa reciente
            </h2>
            <button
              type="button"
              onClick={() => onNavigateTab("auditoria")}
              className="text-xs font-semibold text-[#0077B6] hover:underline cursor-pointer"
            >
              Ver auditoría
            </button>
          </div>

          {auditLogs.length === 0 ? (
            <div className="rounded-2xl bg-[#F7FBFE] p-4 text-xs text-[#4A5872]">
              Aún no se registran eventos en la auditoría. Cada cambio realizado en este panel quedará trazado aquí automáticamente.
            </div>
          ) : (
            <div className="space-y-3">
              {auditLogs.slice(0, 5).map((log) => (
                <div
                  key={log.id}
                  className="flex items-start gap-3 rounded-2xl border border-[#E6EFF6] bg-[#F7FBFE] px-4 py-3"
                >
                  <ShieldCheck
                    className="mt-0.5 h-4 w-4 shrink-0 text-[#0077B6]"
                    aria-hidden="true"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-semibold text-[#023E8A]">
                      {log.summary}
                    </p>
                    <p className="mt-0.5 text-[11px] text-[#4A5872]">
                      {log.admin_email ?? "Superadmin"} ·{" "}
                      {new Date(log.created_at).toLocaleString("es-CL")}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
