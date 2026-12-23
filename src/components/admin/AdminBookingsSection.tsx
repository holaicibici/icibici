"use client";

import * as React from "react";
import {
  CheckCircle2,
  CreditCard,
  Mail,
  MessageCircle,
  QrCode,
  RefreshCw,
  Search,
  UserX,
  X,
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
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer";
import {
  adminGetBookingDiagnosticsAction,
  adminInterveneBookingAction,
} from "@/app/admin/actions";
import { AdminPaginationBar } from "@/components/admin/AdminPaginationBar";
import type {
  AdminActionFeedback,
  AdminBookingDiagnostics,
  AdminBookingItem,
} from "@/components/admin/types";
import { cn } from "@/lib/utils";

interface AdminBookingsSectionProps {
  bookings: AdminBookingItem[];
  initialSearch?: string;
  onFeedback: (feedback: AdminActionFeedback) => void;
  onRefresh: () => void;
}

function subscribeDesktopDrawer(callback: () => void) {
  if (typeof window === "undefined") return () => {};
  const mq = window.matchMedia("(min-width: 1024px)");
  mq.addEventListener("change", callback);
  return () => mq.removeEventListener("change", callback);
}

function getDesktopDrawerSnapshot() {
  if (typeof window === "undefined") return true;
  return window.matchMedia("(min-width: 1024px)").matches;
}

function getDesktopDrawerServerSnapshot() {
  return true;
}

interface BookingDrawerBodyProps {
  booking: AdminBookingItem;
  diagnostics: AdminBookingDiagnostics | null;
  diagnosticsLoading: boolean;
  diagnosticsError: string | null;
  onReloadDiagnostics: () => void;
  onFeedback: (feedback: AdminActionFeedback) => void;
  onRefresh: () => void;
  onClose: () => void;
}

function BookingDrawerBody({
  booking,
  diagnostics,
  diagnosticsLoading,
  diagnosticsError,
  onReloadDiagnostics,
  onFeedback,
  onRefresh,
  onClose,
}: BookingDrawerBodyProps) {
  const [reason, setReason] = React.useState("");
  const [isPending, startTransition] = React.useTransition();

  const statusMeta =
    BOOKING_STATUS_META[booking.status as BookingStatus] ?? {
      label: booking.status,
      variant: "outline" as const,
    };
  const canIntervene =
    booking.status !== "completed" && !booking.status.startsWith("cancelled");

  function handleIntervene(
    action: "force_cancel_refund" | "force_complete" | "force_no_show"
  ) {
    onFeedback({});
    startTransition(async () => {
      const res = await adminInterveneBookingAction({
        bookingId: booking.id,
        action,
        reason,
      });
      onFeedback(res);
      if (res.success) {
        onRefresh();
        onClose();
      }
    });
  }

  return (
    <>
      <DrawerHeader className="flex-row items-start justify-between gap-3">
        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <DrawerTitle className="font-mono">{booking.booking_code}</DrawerTitle>
            <Badge variant={statusMeta.variant}>{statusMeta.label}</Badge>
            {booking.payment_status === "refunded" && (
              <Badge variant="danger">Reembolsada</Badge>
            )}
          </div>
          <DrawerDescription className="truncate">
            {booking.workshop_name} · {booking.service_label}
          </DrawerDescription>
        </div>

        <DrawerClose
          aria-label="Cerrar ficha de reserva"
          className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#F7FBFE] text-[#4A5872] transition-colors hover:bg-[#CAF0F8]/70 hover:text-[#023E8A] cursor-pointer"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </DrawerClose>
      </DrawerHeader>

      <div className="flex-1 overflow-y-auto px-5 py-5 space-y-6 sm:px-6">
        {/* Financial summary */}
        <section className="grid grid-cols-3 gap-2.5 text-center">
          <div className="rounded-2xl bg-[#F7FBFE] px-3 py-2.5">
            <p className="text-[10px] font-bold uppercase tracking-wide text-[#4A5872]">
              Pagado
            </p>
            <p className="mt-0.5 text-sm font-extrabold text-[#023E8A] tabular-nums">
              {formatClp(booking.price_clp)}
            </p>
          </div>
          <div className="rounded-2xl bg-[#F7FBFE] px-3 py-2.5">
            <p className="text-[10px] font-bold uppercase tracking-wide text-[#4A5872]">
              Descuento
            </p>
            <p className="mt-0.5 text-sm font-extrabold text-emerald-700 tabular-nums">
              {booking.discount_clp > 0
                ? `-${formatClp(booking.discount_clp)}`
                : "$0"}
            </p>
          </div>
          <div className="rounded-2xl bg-[#F7FBFE] px-3 py-2.5">
            <p className="text-[10px] font-bold uppercase tracking-wide text-[#4A5872]">
              Comisión
            </p>
            <p className="mt-0.5 text-sm font-extrabold text-[#0077B6] tabular-nums">
              {formatClp(booking.platform_fee_clp)}
            </p>
          </div>
        </section>

        {/* Details */}
        <section className="space-y-2 rounded-2xl bg-[#F7FBFE] p-4 text-xs text-[#0B132B]">
          <p>
            <span className="font-semibold text-[#4A5872]">Ciclista: </span>
            <strong>{booking.customer_name}</strong> ({booking.customer_email} ·{" "}
            <span className="tabular-nums">{booking.customer_phone}</span>)
          </p>
          <p>
            <span className="font-semibold text-[#4A5872]">Agenda: </span>
            <strong>
              {formatBookingDate(booking.scheduled_date)}{" "}
              {formatBookingTime(booking.scheduled_time)}
            </strong>
          </p>
          <p>
            <span className="font-semibold text-[#4A5872]">Bicicleta: </span>
            {booking.bike_brand} {booking.bike_model ?? ""} (
            {booking.bike_type_slug})
          </p>
          <p className="inline-flex items-center gap-1.5 font-mono text-[#0077B6]">
            <QrCode className="h-3.5 w-3.5" aria-hidden="true" />
            QR: {booking.pickup_qr_code}
          </p>
          {booking.coupon_code && (
            <p>
              <span className="font-semibold text-[#4A5872]">Cupón: </span>
              <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-bold text-emerald-800">
                {booking.coupon_code}
              </span>
              {booking.original_price_clp > booking.price_clp && (
                <span className="ml-2 text-[#4A5872] line-through tabular-nums">
                  {formatClp(booking.original_price_clp)}
                </span>
              )}
            </p>
          )}
          <p>
            <span className="font-semibold text-[#4A5872]">Pago: </span>
            <span className="font-semibold">{booking.payment_status}</span>
          </p>
          {booking.mechanic_notes && (
            <p className="rounded-xl bg-white px-3 py-2 text-[#0B132B]">
              <strong className="text-[#023E8A]">Notas mecánico: </strong>
              {booking.mechanic_notes}
            </p>
          )}
          {booking.admin_notes && (
            <p className="rounded-xl bg-[#CAF0F8]/60 px-3 py-2 text-[#023E8A]">
              <strong>Nota admin: </strong>
              {booking.admin_notes}
            </p>
          )}
        </section>

        {/* Diagnostics: Mercado Pago webhooks + Notification logs */}
        <section className="space-y-3 border-t border-[#E6EFF6] pt-5">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#023E8A]">
              Diagnóstico de pagos y avisos
            </h3>
            <button
              type="button"
              onClick={onReloadDiagnostics}
              disabled={diagnosticsLoading}
              className="inline-flex min-h-8 items-center gap-1.5 rounded-full bg-[#F7FBFE] px-3 text-[11px] font-bold text-[#0077B6] transition-colors hover:bg-[#CAF0F8]/60 disabled:opacity-50 cursor-pointer"
            >
              <RefreshCw
                className={cn(
                  "h-3 w-3",
                  diagnosticsLoading && "animate-spin"
                )}
                aria-hidden="true"
              />
              Recargar
            </button>
          </div>

          {diagnosticsError && (
            <p className="rounded-2xl bg-rose-50 px-3.5 py-2.5 text-xs text-rose-900">
              {diagnosticsError}
            </p>
          )}

          {diagnosticsLoading && !diagnostics ? (
            <p className="rounded-2xl bg-[#F7FBFE] px-4 py-4 text-xs text-[#4A5872]">
              Consultando webhooks de Mercado Pago y logs de notificaciones...
            </p>
          ) : (
            <div className="space-y-3">
              {/* Payment webhooks */}
              <div className="space-y-2 rounded-2xl bg-[#F7FBFE] p-3.5">
                <p className="inline-flex items-center gap-1.5 text-[11px] font-extrabold text-[#023E8A]">
                  <CreditCard className="h-3.5 w-3.5" aria-hidden="true" />
                  Eventos Mercado Pago (
                  {diagnostics?.payment_events.length ?? 0})
                </p>
                {!diagnostics || diagnostics.payment_events.length === 0 ? (
                  <p className="text-[11px] text-[#4A5872]">
                    Sin webhooks de pago registrados para esta reserva.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {diagnostics.payment_events.map((ev) => (
                      <div
                        key={ev.id}
                        className="rounded-xl bg-white px-3 py-2 text-[11px] space-y-0.5"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-mono font-bold text-[#023E8A]">
                            {ev.topic} · {ev.external_id}
                          </span>
                          <Badge
                            variant={
                              ev.status === "processed"
                                ? "success"
                                : ev.status === "error"
                                  ? "danger"
                                  : "warning"
                            }
                          >
                            {ev.status}
                          </Badge>
                        </div>
                        <p className="text-[#4A5872] tabular-nums">
                          {new Date(ev.created_at).toLocaleString("es-CL")}
                        </p>
                        {ev.error_message && (
                          <p className="font-medium text-rose-700">
                            {ev.error_message}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Email / WhatsApp logs */}
              <div className="space-y-2 rounded-2xl bg-[#F7FBFE] p-3.5">
                <p className="inline-flex items-center gap-1.5 text-[11px] font-extrabold text-[#023E8A]">
                  <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                  Correos y WhatsApp ({diagnostics?.notifications.length ?? 0})
                </p>
                {!diagnostics || diagnostics.notifications.length === 0 ? (
                  <p className="text-[11px] text-[#4A5872]">
                    Sin notificaciones registradas para esta reserva.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {diagnostics.notifications.map((nl) => (
                      <div
                        key={nl.id}
                        className="rounded-xl bg-white px-3 py-2 text-[11px] space-y-0.5"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1 font-bold text-[#023E8A]">
                            {nl.channel === "whatsapp" ? (
                              <MessageCircle
                                className="h-3 w-3 text-emerald-600"
                                aria-hidden="true"
                              />
                            ) : (
                              <Mail
                                className="h-3 w-3 text-[#0077B6]"
                                aria-hidden="true"
                              />
                            )}
                            {nl.event_type}
                          </span>
                          <Badge
                            variant={
                              nl.status === "sent"
                                ? "success"
                                : nl.status === "failed"
                                  ? "danger"
                                  : "warning"
                            }
                          >
                            {nl.status}
                          </Badge>
                        </div>
                        <p className="truncate text-[#4A5872]">
                          {nl.recipient} ·{" "}
                          <span className="tabular-nums">
                            {new Date(nl.created_at).toLocaleString("es-CL")}
                          </span>
                        </p>
                        {nl.error_message && (
                          <p className="font-medium text-rose-700">
                            {nl.error_message}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </section>

        {/* Administrative intervention */}
        {canIntervene && (
          <section className="space-y-3 border-t border-[#E6EFF6] pt-5">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#023E8A]">
              Intervención administrativa
            </h3>
            <textarea
              rows={2}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Nota o motivo de resolución administrativa..."
              aria-label={`Nota administrativa para reserva ${booking.booking_code}`}
              className="w-full resize-none rounded-2xl border border-[#ADE8F4] bg-[#F7FBFE] px-3.5 py-2.5 text-xs text-[#0B132B] focus-visible:outline-2 focus-visible:outline-[#0077B6]"
            />
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={isPending}
                onClick={() => handleIntervene("force_cancel_refund")}
                className="min-h-10 border-rose-200 text-rose-700 hover:bg-rose-50"
              >
                <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                Cancelar (reembolso 100%)
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={isPending}
                onClick={() => handleIntervene("force_complete")}
                className="min-h-10"
              >
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                Forzar completada
              </Button>
              <Button
                type="button"
                size="sm"
                variant="ghost"
                disabled={isPending}
                onClick={() => handleIntervene("force_no_show")}
                className="min-h-10"
              >
                <UserX className="h-3.5 w-3.5" aria-hidden="true" />
                Marcar no-show
              </Button>
            </div>
          </section>
        )}
      </div>
    </>
  );
}

export function AdminBookingsSection({
  bookings,
  initialSearch = "",
  onFeedback,
  onRefresh,
}: AdminBookingsSectionProps) {
  const isDesktop = React.useSyncExternalStore(
    subscribeDesktopDrawer,
    getDesktopDrawerSnapshot,
    getDesktopDrawerServerSnapshot
  );
  const listTopRef = React.useRef<HTMLDivElement>(null);

  const [search, setSearch] = React.useState(initialSearch);
  const [statusFilter, setStatusFilter] = React.useState("all");
  const [page, setPage] = React.useState(1);
  const [pageSize, setPageSize] = React.useState(10);
  const [selectedBookingId, setSelectedBookingId] = React.useState<
    number | null
  >(null);
  const [diagnostics, setDiagnostics] =
    React.useState<AdminBookingDiagnostics | null>(null);
  const [diagnosticsLoading, setDiagnosticsLoading] = React.useState(false);
  const [diagnosticsError, setDiagnosticsError] = React.useState<string | null>(
    null
  );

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

  const selectedBooking = React.useMemo(
    () => bookings.find((b) => b.id === selectedBookingId) ?? null,
    [bookings, selectedBookingId]
  );

  async function loadDiagnostics(bookingId: number) {
    setDiagnosticsLoading(true);
    setDiagnosticsError(null);
    const res = await adminGetBookingDiagnosticsAction(bookingId);
    if (res.error) {
      setDiagnosticsError(res.error);
      setDiagnostics(null);
    } else {
      setDiagnostics(
        res.data ?? { notifications: [], payment_events: [] }
      );
    }
    setDiagnosticsLoading(false);
  }

  function handleOpenBooking(bookingId: number) {
    setSelectedBookingId(bookingId);
    setDiagnostics(null);
    void loadDiagnostics(bookingId);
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
        <div className="rounded-3xl bg-white p-10 text-center text-sm text-[#4A5872] shadow-[0_10px_28px_rgba(2,62,138,0.06)]">
          No hay reservas que coincidan con el filtro aplicado.
        </div>
      ) : (
        <div className="overflow-hidden rounded-3xl bg-white shadow-[0_10px_28px_rgba(2,62,138,0.06)]">
          <div className="hidden lg:grid lg:grid-cols-[155px_minmax(0,1.6fr)_minmax(0,1.4fr)_145px_125px_105px] lg:items-center lg:gap-4 border-b border-[#E6EFF6] bg-[#F7FBFE]/80 px-5 py-3 text-[11px] font-extrabold uppercase tracking-wider text-[#4A5872]">
            <span>Código · Estado</span>
            <span>Taller y servicio</span>
            <span>Ciclista</span>
            <span>Agenda</span>
            <span>Monto · Com.</span>
            <span className="text-right">Acción</span>
          </div>

          <div className="divide-y divide-[#E6EFF6]">
            {paginated.map((b) => {
              const statusMeta =
                BOOKING_STATUS_META[b.status as BookingStatus] ?? {
                  label: b.status,
                  variant: "outline" as const,
                };

              return (
                <article
                  key={b.id}
                  className="flex flex-col gap-3 px-4 py-3.5 transition-colors hover:bg-[#F7FBFE]/70 sm:px-5 lg:grid lg:grid-cols-[155px_minmax(0,1.6fr)_minmax(0,1.4fr)_145px_125px_105px] lg:items-center lg:gap-4"
                >
                  <div className="space-y-1">
                    <p className="font-mono text-xs font-extrabold text-[#023E8A]">
                      {b.booking_code}
                    </p>
                    <div className="flex flex-wrap gap-1">
                      <Badge variant={statusMeta.variant}>
                        {statusMeta.label}
                      </Badge>
                      {b.payment_status === "refunded" && (
                        <Badge variant="danger">Reembolso</Badge>
                      )}
                    </div>
                  </div>

                  <div className="min-w-0">
                    <p className="truncate text-xs font-extrabold text-[#0B132B]">
                      {b.workshop_name}
                    </p>
                    <p className="truncate text-[11px] text-[#4A5872]">
                      {b.service_label}
                      {b.coupon_code ? ` · ${b.coupon_code}` : ""}
                    </p>
                  </div>

                  <div className="min-w-0">
                    <p className="truncate text-xs font-bold text-[#023E8A]">
                      {b.customer_name}
                    </p>
                    <p className="truncate text-[11px] text-[#4A5872]">
                      {b.customer_email}
                    </p>
                  </div>

                  <div className="text-xs text-[#4A5872] tabular-nums">
                    <p className="font-semibold text-[#0B132B]">
                      {formatBookingDate(b.scheduled_date)}
                    </p>
                    <p className="text-[11px]">
                      {formatBookingTime(b.scheduled_time)}
                    </p>
                  </div>

                  <div className="text-xs tabular-nums">
                    <p className="font-extrabold text-[#023E8A]">
                      {formatClp(b.price_clp)}
                    </p>
                    <p className="text-[11px] text-[#0077B6]">
                      Com.: {formatClp(b.platform_fee_clp)}
                    </p>
                  </div>

                  <div className="flex justify-start lg:justify-end">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => handleOpenBooking(b.id)}
                      className="min-h-9 w-full sm:w-auto"
                    >
                      Gestionar
                    </Button>
                  </div>
                </article>
              );
            })}
          </div>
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

      <Drawer
        open={selectedBooking !== null}
        onOpenChange={(open) => {
          if (!open) {
            setSelectedBookingId(null);
            setDiagnostics(null);
            setDiagnosticsError(null);
          }
        }}
        direction={isDesktop ? "right" : "bottom"}
      >
        <DrawerContent
          className={cn(isDesktop ? "max-w-[560px]" : "max-h-[92dvh]")}
        >
          {selectedBooking && (
            <BookingDrawerBody
              key={selectedBooking.id}
              booking={selectedBooking}
              diagnostics={diagnostics}
              diagnosticsLoading={diagnosticsLoading}
              diagnosticsError={diagnosticsError}
              onReloadDiagnostics={() => {
                void loadDiagnostics(selectedBooking.id);
              }}
              onFeedback={onFeedback}
              onRefresh={onRefresh}
              onClose={() => {
                setSelectedBookingId(null);
                setDiagnostics(null);
              }}
            />
          )}
        </DrawerContent>
      </Drawer>
    </div>
  );
}
