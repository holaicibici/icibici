"use client";

import * as React from "react";
import {
  CheckCircle2,
  QrCode,
  Search,
  UserX,
  XCircle,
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
import { adminInterveneBookingAction } from "@/app/admin/actions";
import { AdminPaginationBar } from "@/components/admin/AdminPaginationBar";
import type {
  AdminActionFeedback,
  AdminBookingItem,
} from "@/components/admin/types";

interface AdminBookingsSectionProps {
  bookings: AdminBookingItem[];
  onFeedback: (feedback: AdminActionFeedback) => void;
  onRefresh: () => void;
}

export function AdminBookingsSection({
  bookings,
  onFeedback,
  onRefresh,
}: AdminBookingsSectionProps) {
  const listTopRef = React.useRef<HTMLDivElement>(null);
  const [search, setSearch] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState("all");
  const [page, setPage] = React.useState(1);
  const [pageSize, setPageSize] = React.useState(10);
  const [reasons, setReasons] = React.useState<Record<number, string>>({});
  const [isPending, startTransition] = React.useTransition();

  const filtered = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    return bookings.filter((b) => {
      if (statusFilter === "active" && !ACTIVE_BOOKING_STATUSES.has(b.status)) {
        return false;
      }
      if (
        statusFilter !== "all" &&
        statusFilter !== "active" &&
        b.status !== statusFilter
      ) {
        return false;
      }
      if (!q) return true;
      return (
        b.booking_code.toLowerCase().includes(q) ||
        b.customer_name.toLowerCase().includes(q) ||
        b.customer_email.toLowerCase().includes(q) ||
        b.workshop_name.toLowerCase().includes(q)
      );
    });
  }, [bookings, statusFilter, search]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paginated = React.useMemo(
    () => filtered.slice((safePage - 1) * pageSize, safePage * pageSize),
    [filtered, safePage, pageSize]
  );

  function handleIntervene(
    bookingId: number,
    action: "force_cancel_refund" | "force_complete" | "force_no_show"
  ) {
    onFeedback({});
    startTransition(async () => {
      const res = await adminInterveneBookingAction({
        bookingId,
        action,
        reason: reasons[bookingId],
      });
      onFeedback(res);
      if (res.success) onRefresh();
    });
  }

  return (
    <div ref={listTopRef} className="space-y-5 scroll-mt-6">
      <div className="grid grid-cols-1 gap-3 rounded-3xl bg-white p-4 shadow-[0_10px_28px_rgba(2,62,138,0.06)] sm:grid-cols-12">
        <div className="relative sm:col-span-8">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#0077B6]"
            aria-hidden="true"
          />
          <input
            type="search"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Buscar por código (IB-...), ciclista o taller..."
            aria-label="Buscar reserva global"
            className="h-10 w-full rounded-xl bg-[#F7FBFE] pl-10 pr-3 text-sm text-[#0B132B] focus-visible:outline-2 focus-visible:outline-[#0077B6]"
          />
        </div>

        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setPage(1);
          }}
          aria-label="Filtrar reservas por estado"
          className="h-10 rounded-xl bg-[#F7FBFE] px-3 text-sm text-[#0B132B] focus-visible:outline-2 focus-visible:outline-[#0077B6] sm:col-span-4"
        >
          <option value="all">Todas ({bookings.length})</option>
          <option value="active">Solo activas</option>
          <option value="pending_payment">Pago pendiente</option>
          <option value="confirmed">Confirmadas</option>
          <option value="received">En taller</option>
          <option value="ready_for_pickup">Listas para retirar</option>
          <option value="completed">Entregadas</option>
          <option value="cancelled_by_workshop">Canceladas por taller/admin</option>
          <option value="cancelled_by_customer">Canceladas por ciclista</option>
          <option value="no_show">No-show</option>
          <option value="expired">Pago expirado</option>
        </select>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-3xl bg-white p-8 text-center text-sm text-[#4A5872] shadow-[0_10px_28px_rgba(2,62,138,0.06)]">
          No hay reservas que coincidan con el filtro aplicado.
        </div>
      ) : (
        <div className="space-y-4">
          {paginated.map((b) => {
            const statusMeta =
              BOOKING_STATUS_META[b.status as BookingStatus] ?? {
                label: b.status,
                variant: "outline" as const,
              };
            const canIntervene =
              b.status !== "completed" &&
              !b.status.startsWith("cancelled");

            return (
              <article
                key={b.id}
                className="rounded-3xl bg-white p-5 shadow-[0_10px_28px_rgba(2,62,138,0.06)] space-y-4"
              >
                <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-start">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-sm font-extrabold text-[#023E8A]">
                        {b.booking_code}
                      </span>
                      <Badge variant={statusMeta.variant}>
                        {statusMeta.label}
                      </Badge>
                      {b.payment_status === "refunded" && (
                        <Badge variant="danger">Reembolsada</Badge>
                      )}
                      {b.coupon_code && (
                        <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-800 border border-emerald-200">
                          Cupón {b.coupon_code} (-{formatClp(b.discount_clp)})
                        </span>
                      )}
                    </div>

                    <p className="text-sm font-bold text-[#0B132B]">
                      {b.workshop_name} · {b.service_label}
                    </p>
                    <p className="text-xs text-[#4A5872]">
                      Ciclista: {b.customer_name} ({b.customer_email} ·{" "}
                      {b.customer_phone})
                    </p>
                    <p className="text-xs text-[#4A5872]">
                      Agenda: {formatBookingDate(b.scheduled_date)}{" "}
                      {formatBookingTime(b.scheduled_time)} · Bici:{" "}
                      {b.bike_brand} {b.bike_model ?? ""} ({b.bike_type_slug})
                    </p>
                    <p className="inline-flex items-center gap-1.5 text-xs font-mono text-[#0077B6]">
                      <QrCode className="h-3.5 w-3.5" aria-hidden="true" />
                      {b.pickup_qr_code}
                    </p>
                    {b.admin_notes && (
                      <p className="rounded-xl bg-[#CAF0F8]/50 px-3 py-1.5 text-xs text-[#023E8A]">
                        Nota admin: {b.admin_notes}
                      </p>
                    )}
                  </div>

                  <div className="rounded-2xl border border-[#E6EFF6] bg-[#F7FBFE] px-4 py-3 text-right lg:min-w-[200px]">
                    {b.discount_clp > 0 && (
                      <p className="text-xs text-[#4A5872] line-through tabular-nums">
                        {formatClp(b.original_price_clp)}
                      </p>
                    )}
                    <p className="font-[family-name:var(--font-display)] text-xl font-extrabold text-[#023E8A] tabular-nums">
                      {formatClp(b.price_clp)}
                    </p>
                    <p className="text-[11px] font-semibold text-[#0077B6] tabular-nums">
                      Comisión icibici: {formatClp(b.platform_fee_clp)}
                    </p>
                  </div>
                </div>

                {canIntervene && (
                  <div className="flex flex-col gap-2 border-t border-[#E6EFF6] pt-3 lg:flex-row lg:items-center">
                    <input
                      type="text"
                      value={reasons[b.id] ?? ""}
                      onChange={(e) =>
                        setReasons((prev) => ({
                          ...prev,
                          [b.id]: e.target.value,
                        }))
                      }
                      placeholder="Nota o motivo de resolución administrativa..."
                      aria-label={`Nota administrativa para reserva ${b.booking_code}`}
                      className="h-9 flex-1 rounded-xl border border-[#ADE8F4] bg-[#F7FBFE] px-3 text-xs"
                    />
                    <div className="flex flex-wrap gap-2">
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        disabled={isPending}
                        onClick={() =>
                          handleIntervene(b.id, "force_cancel_refund")
                        }
                        className="border-rose-200 text-rose-700 hover:bg-rose-50"
                      >
                        <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                        Cancelar (reembolso 100%)
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        disabled={isPending}
                        onClick={() => handleIntervene(b.id, "force_complete")}
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                        Forzar completada
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        disabled={isPending}
                        onClick={() => handleIntervene(b.id, "force_no_show")}
                      >
                        <UserX className="h-3.5 w-3.5" aria-hidden="true" />
                        Marcar no-show
                      </Button>
                    </div>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}

      <AdminPaginationBar
        totalItems={filtered.length}
        currentPage={safePage}
        pageSize={pageSize}
        itemLabel="reservas"
        scrollTargetRef={listTopRef}
        onPageChange={setPage}
        onPageSizeChange={(nextSize) => {
          setPageSize(nextSize);
          setPage(1);
        }}
      />
    </div>
  );
}
