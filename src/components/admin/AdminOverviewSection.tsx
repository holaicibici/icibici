"use client";

import * as React from "react";
import {
  AlertTriangle,
  ArrowRight,
  CalendarCheck,
  Coins,
  Download,
  ShieldCheck,
  Store,
  Tag,
  TrendingUp,
  Users,
} from "lucide-react";
import { COMMUNES, formatClp } from "@/lib/catalog";
import {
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
  AdminDashboardMetrics,
  AdminPeriodKey,
  AdminReviewItem,
  AdminTabKey,
  AdminUserItem,
  AdminWorkshopItem,
} from "@/components/admin/types";
import { cn } from "@/lib/utils";

interface AdminOverviewSectionProps {
  metrics: AdminDashboardMetrics;
  workshops: AdminWorkshopItem[];
  users: AdminUserItem[];
  bookings: AdminBookingItem[];
  coupons: AdminCouponItem[];
  reviews: AdminReviewItem[];
  auditLogs: AdminAuditLogItem[];
  onNavigateTab: (tab: AdminTabKey) => void;
}

const PERIOD_OPTIONS: Array<{ key: AdminPeriodKey; label: string }> = [
  { key: "month", label: "Este mes" },
  { key: "last_30d", label: "Últimos 30 días" },
  { key: "all_time", label: "Histórico" },
];

function escapeCsvCell(value: string | number): string {
  const str = String(value);
  if (/[",\n\r;]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function AdminOverviewSection({
  metrics,
  workshops,
  users,
  bookings,
  coupons,
  reviews,
  auditLogs,
  onNavigateTab,
}: AdminOverviewSectionProps) {
  const [period, setPeriod] = React.useState<AdminPeriodKey>(() =>
    metrics.month.total_bookings > 0 ? "month" : "all_time"
  );

  const communeMap = React.useMemo(
    () => new Map(COMMUNES.map((c) => [c.slug, c.label])),
    []
  );

  const periodMetrics = metrics[period];
  const pendingWorkshops = workshops.filter((w) => w.status === "pending");
  const approvedWorkshops = workshops.filter((w) => w.status === "approved");
  const featuredWorkshops = approvedWorkshops.filter((w) => w.is_featured);

  const suspendedUsersCount = users.filter((u) => u.is_suspended).length;
  const cyclistsCount = users.filter((u) => u.role === "cyclist").length;
  const workshopOwnersCount = users.filter((u) => u.role === "workshop").length;
  const adminsCount = users.filter((u) => u.role === "admin").length;
  const activeCouponsCount = coupons.filter((c) => c.active).length;
  const hiddenReviewsCount = reviews.filter((r) => r.is_hidden).length;

  const periodLabel =
    PERIOD_OPTIONS.find((p) => p.key === period)?.label ?? "Histórico";

  function handleExportCsv() {
    const header = [
      "Taller",
      "Comuna",
      "Reservas totales",
      "Reservas pagadas",
      "Completadas",
      "GMV CLP",
      "Descuentos CLP",
      "Comision icibici CLP",
      "% Comision actual",
    ];

    const rows = periodMetrics.by_workshop.map((w) => [
      w.workshop_name,
      communeMap.get(w.commune_slug) ?? w.commune_slug,
      w.total_bookings,
      w.paid_bookings,
      w.completed_bookings,
      w.gmv_clp,
      w.discounts_clp,
      w.commissions_clp,
      w.commission_rate_pct,
    ]);

    const csvLines = [header, ...rows]
      .map((row) => row.map(escapeCsvCell).join(";"))
      .join("\r\n");

    const blob = new Blob(["\uFEFF" + csvLines], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const today = new Date().toISOString().slice(0, 10);
    const link = document.createElement("a");
    link.href = url;
    link.download = `icibici-resumen-${period}-${today}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-6">
      {/* Period filter bar */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div
          role="group"
          aria-label="Período de métricas financieras"
          className="inline-flex flex-wrap gap-1 rounded-2xl bg-white p-1.5 shadow-[0_8px_24px_rgba(2,62,138,0.05)]"
        >
          {PERIOD_OPTIONS.map((option) => {
            const active = period === option.key;
            return (
              <button
                key={option.key}
                type="button"
                onClick={() => setPeriod(option.key)}
                aria-pressed={active}
                className={cn(
                  "min-h-9 rounded-xl px-3.5 text-xs font-bold transition-colors cursor-pointer sm:text-sm",
                  active
                    ? "bg-[#023E8A] text-white shadow-xs"
                    : "text-[#4A5872] hover:text-[#023E8A]"
                )}
              >
                {option.label}
              </button>
            );
          })}
        </div>

        <p className="text-xs font-medium text-[#4A5872]">
          Cálculo exacto en SQL sin límite de filas · Período:{" "}
          <strong className="font-bold text-[#023E8A]">{periodLabel}</strong>
        </p>
      </div>

      {/* Exact SQL KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <div className="rounded-3xl bg-white p-5 shadow-[0_10px_28px_rgba(2,62,138,0.06)]">
          <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wide text-[#0077B6]">
            <span>GMV reservas vigentes</span>
            <TrendingUp className="h-4 w-4" aria-hidden="true" />
          </div>
          <p className="mt-2 font-[family-name:var(--font-display)] text-3xl font-extrabold text-[#023E8A] tabular-nums">
            {formatClp(periodMetrics.gmv_clp)}
          </p>
          <p className="mt-1 text-xs text-[#4A5872] tabular-nums">
            {periodMetrics.paid_bookings} cobradas · Descuentos:{" "}
            {formatClp(periodMetrics.discounts_clp)}
          </p>
        </div>

        <div className="rounded-3xl bg-white p-5 shadow-[0_10px_28px_rgba(2,62,138,0.06)]">
          <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wide text-[#0077B6]">
            <span>Comisiones plataforma</span>
            <Coins className="h-4 w-4" aria-hidden="true" />
          </div>
          <p className="mt-2 font-[family-name:var(--font-display)] text-3xl font-extrabold text-[#023E8A] tabular-nums">
            {formatClp(periodMetrics.commissions_clp)}
          </p>
          <p className="mt-1 text-xs text-[#4A5872]">
            Según % aplicado al crear cada reserva ({periodLabel})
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
            <span>Reservas ({periodLabel})</span>
            <CalendarCheck className="h-4 w-4" aria-hidden="true" />
          </div>
          <p className="mt-2 font-[family-name:var(--font-display)] text-3xl font-extrabold text-[#023E8A] tabular-nums">
            {periodMetrics.total_bookings}
          </p>
          <p className="mt-1 text-xs text-[#4A5872] tabular-nums">
            {periodMetrics.active_bookings} activas ·{" "}
            {periodMetrics.completed_bookings} completadas ·{" "}
            {periodMetrics.cancelled_bookings} canceladas/no-show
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

      {/* Per-workshop financial breakdown + CSV export */}
      <section className="overflow-hidden rounded-3xl bg-white shadow-[0_10px_28px_rgba(2,62,138,0.06)]">
        <div className="flex flex-col justify-between gap-3 border-b border-[#E6EFF6] px-6 py-4 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-lg font-bold text-[#023E8A]">
              Rendimiento por taller · {periodLabel}
            </h2>
            <p className="text-xs text-[#4A5872]">
              Desglose exacto de reservas, ventas brutas (GMV) y comisión icibici para control y liquidaciones.
            </p>
          </div>
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={periodMetrics.by_workshop.length === 0}
            onClick={handleExportCsv}
            className="min-h-9 shrink-0"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            Exportar CSV
          </Button>
        </div>

        {periodMetrics.by_workshop.length === 0 ? (
          <p className="px-6 py-8 text-center text-sm text-[#4A5872]">
            No hay reservas registradas en el período seleccionado ({periodLabel}).
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] text-left text-xs">
              <thead>
                <tr className="border-b border-[#E6EFF6] bg-[#F7FBFE]/80 text-[11px] font-extrabold uppercase tracking-wider text-[#4A5872]">
                  <th className="px-6 py-3">Taller</th>
                  <th className="px-4 py-3 text-right">Reservas</th>
                  <th className="px-4 py-3 text-right">Completadas</th>
                  <th className="px-4 py-3 text-right">GMV</th>
                  <th className="px-4 py-3 text-right">Descuentos</th>
                  <th className="px-4 py-3 text-right">Comisión icibici</th>
                  <th className="px-6 py-3 text-right">% actual</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E6EFF6]">
                {periodMetrics.by_workshop.map((w) => (
                  <tr
                    key={w.workshop_id}
                    className="transition-colors hover:bg-[#F7FBFE]/70"
                  >
                    <td className="px-6 py-3.5">
                      <p className="font-extrabold text-[#023E8A]">
                        {w.workshop_name}
                      </p>
                      <p className="text-[11px] text-[#4A5872]">
                        {communeMap.get(w.commune_slug) ?? w.commune_slug}
                      </p>
                    </td>
                    <td className="px-4 py-3.5 text-right font-bold text-[#0B132B] tabular-nums">
                      {w.total_bookings}
                    </td>
                    <td className="px-4 py-3.5 text-right font-semibold text-[#4A5872] tabular-nums">
                      {w.completed_bookings}
                    </td>
                    <td className="px-4 py-3.5 text-right font-extrabold text-[#023E8A] tabular-nums">
                      {formatClp(w.gmv_clp)}
                    </td>
                    <td className="px-4 py-3.5 text-right text-[#4A5872] tabular-nums">
                      {formatClp(w.discounts_clp)}
                    </td>
                    <td className="px-4 py-3.5 text-right font-extrabold text-[#0077B6] tabular-nums">
                      {formatClp(w.commissions_clp)}
                    </td>
                    <td className="px-6 py-3.5 text-right font-semibold text-[#4A5872] tabular-nums">
                      {w.commission_rate_pct}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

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
                    className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[#F7FBFE] px-4 py-3"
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
                  className="flex items-start gap-3 rounded-2xl bg-[#F7FBFE] px-4 py-3"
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
