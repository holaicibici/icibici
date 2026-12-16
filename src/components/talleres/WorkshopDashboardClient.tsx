"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  Bike,
  Calendar,
  CalendarCheck,
  CalendarX2,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  CreditCard,
  ExternalLink,
  Link2Off,
  Phone,
  QrCode,
  Star,
  Wrench,
  X,
} from "lucide-react";
import {
  BIKE_TYPES,
  BRAKE_LABELS,
  COMMUNES,
  DRIVETRAIN_LABELS,
  SERVICES,
  formatClp,
} from "@/lib/catalog";
import {
  ACTIVE_BOOKING_STATUSES,
  BOOKING_STATUS_META,
  formatBookingDate,
  formatBookingTime,
  type BookingStatus,
} from "@/lib/bookings";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  closeBookingChecklistAction,
  confirmPickupQrAction,
  disconnectWorkshopMpAction,
  saveWorkshopServiceAction,
  toggleBlockedDateAction,
  toggleScheduleSlotAction,
  updateWorkshopAgendaSettingsAction,
  updateWorkshopOpeningHoursAction,
  workshopBookingStatusAction,
} from "@/app/talleres/actions";
import {
  ORDERED_DAYS,
  type DayKey,
  type WeeklyOpeningHours,
} from "@/lib/opening-hours";

export interface WorkshopDashboardProps {
  workshop: {
    id: number;
    slug: string;
    name: string;
    commune_slug: string;
    address: string;
    phone: string | null;
    status: string;
    rejection_reason: string | null;
    rating_avg: number;
    review_count: number;
    min_advance_hours: number;
    max_daily_bikes: number;
    commission_rate_pct: number;
    opening_hours: WeeklyOpeningHours;
    mp_connected: boolean;
    mp_account_id: string | null;
    mp_connected_at: string | null;
    mp_live_mode: boolean;
  };
  bookings: {
    id: number;
    booking_code: string;
    service_slug: string;
    service_label: string;
    price_clp: number;
    estimated_delivery: string;
    scheduled_date: string;
    scheduled_time: string;
    customer_name: string;
    customer_email: string;
    customer_phone: string;
    bike_brand: string;
    bike_model: string | null;
    bike_type_slug: string;
    bike_brake_type: string;
    bike_drivetrain_type: string;
    notes: string | null;
    mechanic_notes: string | null;
    status: string;
    pickup_qr_code: string;
  }[];
  services: {
    service_slug: string;
    price_clp: number;
    estimated_delivery: string;
    includes_description: string;
    active: boolean;
  }[];
  schedules: {
    day_of_week: number;
    slot_time: string;
    capacity: number;
    active: boolean;
  }[];
  blockedDates: {
    id: number;
    blocked_date: string;
    reason: string | null;
  }[];
  componentTemplates: {
    bike_type_slug: string;
    component_key: string;
    label: string;
    sort_order: number;
  }[];
  mpOAuthConfigured?: boolean;
  initialTab?: string;
  mpConnectedParam?: boolean;
  mpErrorParam?: string;
}

type WorkshopTabKey =
  | "reservas"
  | "retiro-qr"
  | "agenda"
  | "servicios"
  | "pagos";

const TAB_ITEMS: {
  key: WorkshopTabKey;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { key: "reservas", label: "Reservas", icon: CalendarCheck },
  { key: "retiro-qr", label: "Confirmar retiro QR", icon: QrCode },
  { key: "agenda", label: "Horarios y cupos", icon: Calendar },
  { key: "servicios", label: "Servicios y tarifas", icon: Wrench },
  { key: "pagos", label: "Pagos MP", icon: CreditCard },
];

const WEEKDAYS = [
  { dow: 1, label: "Lunes" },
  { dow: 2, label: "Martes" },
  { dow: 3, label: "Miércoles" },
  { dow: 4, label: "Jueves" },
  { dow: 5, label: "Viernes" },
  { dow: 6, label: "Sábado" },
  { dow: 0, label: "Domingo" },
];

const DEFAULT_SLOT_TIMES = ["09:30", "11:30", "15:00", "17:00"];

export function WorkshopDashboardClient({
  workshop,
  bookings,
  services,
  schedules,
  blockedDates,
  componentTemplates,
  mpOAuthConfigured = false,
  initialTab,
  mpConnectedParam = false,
  mpErrorParam,
}: WorkshopDashboardProps) {
  const router = useRouter();
  const [activeTab, setActiveTab] = React.useState<WorkshopTabKey>(() => {
    if (
      initialTab === "reservas" ||
      initialTab === "retiro-qr" ||
      initialTab === "agenda" ||
      initialTab === "servicios" ||
      initialTab === "pagos"
    ) {
      return initialTab;
    }
    return "reservas";
  });
  const [feedback, setFeedback] = React.useState<{
    error?: string;
    success?: string;
  }>({});
  const [isPending, startTransition] = React.useTransition();

  // T8 checklist modal state
  const [closingBooking, setClosingBooking] = React.useState<
    WorkshopDashboardProps["bookings"][number] | null
  >(null);
  const [checklistState, setChecklistState] = React.useState<
    {
      component_key: string;
      component_label: string;
      status: "bien" | "revisar_pronto" | "cambiar_ahora";
      note: string;
    }[]
  >([]);
  const [mechanicNotes, setMechanicNotes] = React.useState("");
  const modalRef = React.useRef<HTMLDivElement>(null);

  // T9 QR input
  const [qrInput, setQrInput] = React.useState("");

  // T6 Agenda settings
  const [minAdvanceHours, setMinAdvanceHours] = React.useState(
    String(workshop.min_advance_hours)
  );
  const [maxDailyBikes, setMaxDailyBikes] = React.useState(
    String(workshop.max_daily_bikes)
  );
  const [blockDateInput, setBlockDateInput] = React.useState("");
  const [blockReasonInput, setBlockReasonInput] = React.useState("");
  const [openingHoursDraft, setOpeningHoursDraft] =
    React.useState<WeeklyOpeningHours>(() => workshop.opening_hours);

  // T3 Service edits
  const [serviceDrafts, setServiceDrafts] = React.useState<
    Record<
      string,
      { price: string; delivery: string; includes: string; active: boolean }
    >
  >(() => {
    const map: Record<
      string,
      { price: string; delivery: string; includes: string; active: boolean }
    > = {};
    for (const s of SERVICES) {
      const existing = services.find((ws) => ws.service_slug === s.slug);
      map[s.slug] = {
        price: existing ? String(existing.price_clp) : "20000",
        delivery: existing?.estimated_delivery ?? s.estimatedDeliveryDefault,
        includes: existing?.includes_description ?? s.shortDescription,
        active: existing?.active ?? false,
      };
    }
    return map;
  });

  React.useEffect(() => {
    if (!closingBooking) return;
    const prev = document.activeElement as HTMLElement | null;
    const first = modalRef.current?.querySelector<HTMLElement>(
      "button, select, input, textarea"
    );
    first?.focus();

    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setClosingBooking(null);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      prev?.focus();
    };
  }, [closingBooking]);

  function openChecklistModal(booking: WorkshopDashboardProps["bookings"][number]) {
    const templates = componentTemplates
      .filter((t) => t.bike_type_slug === booking.bike_type_slug)
      .sort((a, b) => a.sort_order - b.sort_order);

    const rows =
      templates.length > 0
        ? templates.map((t) => ({
            component_key: t.component_key,
            component_label: t.label,
            status: "bien" as const,
            note: "",
          }))
        : [
            {
              component_key: "cadena",
              component_label: "Cadena",
              status: "bien" as const,
              note: "",
            },
            {
              component_key: "frenos",
              component_label: "Frenos",
              status: "bien" as const,
              note: "",
            },
          ];

    setChecklistState(rows);
    setMechanicNotes("");
    setClosingBooking(booking);
  }

  function handleStatusChange(
    bookingId: number,
    action: "mark_received" | "mark_no_show" | "cancel_by_workshop"
  ) {
    setFeedback({});
    startTransition(async () => {
      const res = await workshopBookingStatusAction({ bookingId, action });
      setFeedback(res);
      if (res.success) router.refresh();
    });
  }

  function handleCloseServiceSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!closingBooking) return;
    setFeedback({});
    startTransition(async () => {
      const res = await closeBookingChecklistAction({
        bookingId: closingBooking.id,
        items: checklistState.map((item) => ({
          component_key: item.component_key,
          component_label: item.component_label,
          status: item.status,
          note: item.note || undefined,
        })),
        mechanicNotes,
      });
      setFeedback(res);
      if (res.success) {
        setClosingBooking(null);
        router.refresh();
      }
    });
  }

  function handleConfirmQr(codeOverride?: string) {
    setFeedback({});
    const codeToUse = codeOverride ?? qrInput;
    startTransition(async () => {
      const res = await confirmPickupQrAction({
        workshopId: workshop.id,
        qrCode: codeToUse,
      });
      setFeedback(res);
      if (res.success) {
        setQrInput("");
        router.refresh();
      }
    });
  }

  function handleSaveAgendaSettings(e: React.FormEvent) {
    e.preventDefault();
    setFeedback({});
    startTransition(async () => {
      const res = await updateWorkshopAgendaSettingsAction({
        workshopId: workshop.id,
        minAdvanceHours: Number(minAdvanceHours),
        maxDailyBikes: Number(maxDailyBikes),
      });
      setFeedback(res);
      if (res.success) router.refresh();
    });
  }

  function handleSaveOpeningHours(e: React.FormEvent) {
    e.preventDefault();
    setFeedback({});
    startTransition(async () => {
      const res = await updateWorkshopOpeningHoursAction({
        workshopId: workshop.id,
        openingHours: openingHoursDraft,
      });
      setFeedback(res);
      if (res.success) router.refresh();
    });
  }

  function handleToggleOpeningDay(dayKey: DayKey) {
    setOpeningHoursDraft((prev) => ({
      ...prev,
      [dayKey]: prev[dayKey] ? null : { open: "09:30", close: "19:00" },
    }));
  }

  function handleChangeOpeningTime(
    dayKey: DayKey,
    field: "open" | "close",
    value: string
  ) {
    setOpeningHoursDraft((prev) => {
      const current = prev[dayKey] ?? { open: "09:30", close: "19:00" };
      return {
        ...prev,
        [dayKey]: {
          ...current,
          [field]: value,
        },
      };
    });
  }

  function handleToggleSlot(dayOfWeek: number, slotTime: string, active: boolean) {
    setFeedback({});
    startTransition(async () => {
      const res = await toggleScheduleSlotAction({
        workshopId: workshop.id,
        dayOfWeek,
        slotTime,
        active,
      });
      setFeedback(res);
      if (res.success) router.refresh();
    });
  }

  function handleAddBlockedDate(e: React.FormEvent) {
    e.preventDefault();
    setFeedback({});
    startTransition(async () => {
      const res = await toggleBlockedDateAction({
        workshopId: workshop.id,
        blockedDate: blockDateInput,
        reason: blockReasonInput,
        remove: false,
      });
      setFeedback(res);
      if (res.success) {
        setBlockDateInput("");
        setBlockReasonInput("");
        router.refresh();
      }
    });
  }

  function handleRemoveBlockedDate(blockedDate: string) {
    setFeedback({});
    startTransition(async () => {
      const res = await toggleBlockedDateAction({
        workshopId: workshop.id,
        blockedDate,
        remove: true,
      });
      setFeedback(res);
      if (res.success) router.refresh();
    });
  }

  function handleSaveService(serviceSlug: string) {
    const draft = serviceDrafts[serviceSlug];
    if (!draft) return;
    setFeedback({});
    startTransition(async () => {
      const res = await saveWorkshopServiceAction({
        workshopId: workshop.id,
        serviceSlug,
        priceClp: Number(draft.price),
        estimatedDelivery: draft.delivery,
        includesDescription: draft.includes,
        active: draft.active,
      });
      setFeedback(res);
      if (res.success) router.refresh();
    });
  }

  const activeBookings = bookings.filter((b) => ACTIVE_BOOKING_STATUSES.has(b.status));
  const readyForPickupBookings = bookings.filter(
    (b) => b.status === "ready_for_pickup"
  );
  const pastBookings = bookings.filter((b) => !ACTIVE_BOOKING_STATUSES.has(b.status));
  const communeLabel =
    COMMUNES.find((c) => c.slug === workshop.commune_slug)?.label ??
    workshop.commune_slug;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div className="space-y-1.5">
          <h1 className="text-3xl font-extrabold tracking-tight text-[#023E8A] sm:text-4xl">
            {workshop.name}
          </h1>
          <p className="text-sm text-[#4A5872] sm:text-base">
            {workshop.address} · {communeLabel}
            {workshop.review_count > 0 && ` · ★ ${workshop.rating_avg.toFixed(1)} (${workshop.review_count})`}
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Badge
            variant={
              workshop.status === "approved"
                ? "success"
                : workshop.status === "pending"
                  ? "warning"
                  : "danger"
            }
            className="px-3 py-1 text-xs"
          >
            {workshop.status === "approved"
              ? "Publicado y activo"
              : workshop.status === "pending"
                ? "Pendiente de aprobación"
                : "Rechazado / Suspendido"}
          </Badge>
        </div>
      </div>

      {workshop.status === "pending" && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          Tu taller está en revisión por el equipo de icibici. Mientras tanto puedes ajustar tus horarios, cupos y tarifas.
        </div>
      )}

      {workshop.status === "rejected" && (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-900">
          Inscripción rechazada{workshop.rejection_reason ? `: ${workshop.rejection_reason}` : "."}
        </div>
      )}

      {feedback.error && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm font-medium text-rose-900"
        >
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" aria-hidden="true" />
          <span>{feedback.error}</span>
        </div>
      )}

      {feedback.success && (
        <div className="flex items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-medium text-emerald-900">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
          <span>{feedback.success}</span>
        </div>
      )}

      {mpConnectedParam && (
        <div className="flex items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-medium text-emerald-900">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
          <span>
            ¡Cuenta de Mercado Pago vinculada correctamente! Ya puedes recibir pagos con Split directo.
          </span>
        </div>
      )}

      {mpErrorParam && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm font-medium text-rose-900"
        >
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" aria-hidden="true" />
          <span>
            {mpErrorParam === "not_configured"
              ? "Faltan credenciales de Mercado Pago (MERCADOPAGO_CLIENT_ID / CLIENT_SECRET / SUPABASE_SECRET_KEY) en el entorno."
              : `No pudimos completar la vinculación con Mercado Pago (${mpErrorParam}).`}
          </span>
        </div>
      )}

      {/* Tabs */}
      <div
        role="tablist"
        aria-label="Secciones del panel de taller"
        className="flex flex-wrap gap-2 rounded-2xl border border-[#ADE8F4] bg-white p-1.5 shadow-[0_6px_24px_rgba(2,62,138,0.04)]"
      >
        {TAB_ITEMS.map((tab, index) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              id={`ws-tab-${tab.key}`}
              type="button"
              role="tab"
              aria-selected={isActive}
              aria-controls={`ws-panel-${tab.key}`}
              tabIndex={isActive ? 0 : -1}
              onClick={() => setActiveTab(tab.key)}
              onKeyDown={(e) => {
                if (e.key === "ArrowRight") {
                  e.preventDefault();
                  const next = TAB_ITEMS[(index + 1) % TAB_ITEMS.length];
                  setActiveTab(next.key);
                  document.getElementById(`ws-tab-${next.key}`)?.focus();
                } else if (e.key === "ArrowLeft") {
                  e.preventDefault();
                  const prev =
                    TAB_ITEMS[(index - 1 + TAB_ITEMS.length) % TAB_ITEMS.length];
                  setActiveTab(prev.key);
                  document.getElementById(`ws-tab-${prev.key}`)?.focus();
                }
              }}
              className={cn(
                "inline-flex min-h-[44px] flex-1 min-w-[150px] items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-colors cursor-pointer",
                isActive
                  ? "bg-[#023E8A] text-white shadow-sm"
                  : "text-[#4A5872] hover:bg-[#CAF0F8]/50 hover:text-[#023E8A]"
              )}
            >
              <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: Reservas (T7 + T8 trigger) */}
      {activeTab === "reservas" && (
        <section
          id="ws-panel-reservas"
          role="tabpanel"
          aria-labelledby="ws-tab-reservas"
          className="space-y-6"
        >
          <h2 className="text-xl font-bold text-[#023E8A]">
            Reservas activas ({activeBookings.length})
          </h2>

          {activeBookings.length === 0 ? (
            <div className="rounded-3xl border border-[#ADE8F4] bg-white p-8 text-center text-sm text-[#4A5872]">
              No tienes reservas activas por atender en este momento.
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
              {activeBookings.map((booking) => {
                const meta =
                  BOOKING_STATUS_META[booking.status as BookingStatus] ??
                  BOOKING_STATUS_META.confirmed;
                const bikeTypeLabel =
                  BIKE_TYPES.find((t) => t.slug === booking.bike_type_slug)?.label ??
                  booking.bike_type_slug;

                return (
                  <article
                    key={booking.id}
                    className="flex flex-col justify-between gap-4 rounded-3xl border border-[#ADE8F4] bg-white p-6 shadow-[0_8px_24px_rgba(2,62,138,0.05)]"
                  >
                    <div className="space-y-3">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <p className="text-xs font-bold uppercase tracking-wider text-[#0077B6]">
                            {booking.booking_code} · {formatClp(booking.price_clp)}
                          </p>
                          <h3 className="text-lg font-bold text-[#023E8A]">
                            {booking.service_label}
                          </h3>
                        </div>
                        <Badge variant={meta.variant}>{meta.label}</Badge>
                      </div>

                      <div className="rounded-2xl bg-[#F7FBFE] p-3.5 text-xs space-y-1">
                        <p className="font-bold text-[#023E8A]">
                          {booking.customer_name}
                        </p>
                        <p className="flex items-center gap-1.5 text-[#4A5872]">
                          <Phone className="h-3.5 w-3.5 text-[#0077B6]" aria-hidden="true" />
                          {booking.customer_phone} · {booking.customer_email}
                        </p>
                        <p className="flex items-center gap-1.5 text-[#0B132B]">
                          <Calendar className="h-3.5 w-3.5 text-[#0077B6]" aria-hidden="true" />
                          Recepción: {formatBookingDate(booking.scheduled_date)}{" "}
                          {formatBookingTime(booking.scheduled_time)}
                        </p>
                      </div>

                      <div className="text-xs text-[#4A5872] space-y-1">
                        <p className="flex items-center gap-1.5 font-semibold text-[#0B132B]">
                          <Bike className="h-3.5 w-3.5 text-[#0077B6]" aria-hidden="true" />
                          {booking.bike_brand}
                          {booking.bike_model ? ` ${booking.bike_model}` : ""} ·{" "}
                          {bikeTypeLabel}
                        </p>
                        <p>
                          Frenos:{" "}
                          {BRAKE_LABELS[booking.bike_brake_type] ??
                            booking.bike_brake_type}{" "}
                          · Transmisión:{" "}
                          {DRIVETRAIN_LABELS[booking.bike_drivetrain_type] ??
                            booking.bike_drivetrain_type}
                        </p>
                        {booking.notes && (
                          <p className="text-[#023E8A]">
                            Nota ciclista: {booking.notes}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 border-t border-[#E6EFF6] pt-4">
                      {booking.status === "confirmed" && (
                        <>
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            disabled={isPending}
                            onClick={() =>
                              handleStatusChange(booking.id, "mark_received")
                            }
                          >
                            Marcar recibida
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            disabled={isPending}
                            onClick={() => openChecklistModal(booking)}
                          >
                            <ClipboardCheck className="h-3.5 w-3.5" aria-hidden="true" />
                            Cerrar servicio + QR
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            variant="ghost"
                            disabled={isPending}
                            onClick={() =>
                              handleStatusChange(booking.id, "mark_no_show")
                            }
                          >
                            No asistió
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            variant="ghost"
                            disabled={isPending}
                            onClick={() =>
                              handleStatusChange(booking.id, "cancel_by_workshop")
                            }
                            className="text-rose-700 hover:bg-rose-50"
                          >
                            Cancelar
                          </Button>
                        </>
                      )}

                      {booking.status === "received" && (
                        <Button
                          type="button"
                          size="sm"
                          disabled={isPending}
                          onClick={() => openChecklistModal(booking)}
                        >
                          <ClipboardCheck className="h-3.5 w-3.5" aria-hidden="true" />
                          Cerrar servicio y generar QR
                        </Button>
                      )}

                      {booking.status === "ready_for_pickup" && (
                        <div className="flex w-full items-center justify-between gap-2">
                          <span className="font-mono text-xs font-bold text-[#023E8A]">
                            QR: {booking.pickup_qr_code}
                          </span>
                          <Button
                            type="button"
                            size="sm"
                            onClick={() => {
                              setQrInput(booking.pickup_qr_code);
                              setActiveTab("retiro-qr");
                            }}
                          >
                            Confirmar retiro QR
                          </Button>
                        </div>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}

          {pastBookings.length > 0 && (
            <div className="space-y-3 pt-4">
              <h3 className="text-base font-bold text-[#023E8A]">
                Historial reciente ({pastBookings.length})
              </h3>
              <div className="space-y-2">
                {pastBookings.slice(0, 10).map((b) => {
                  const meta =
                    BOOKING_STATUS_META[b.status as BookingStatus] ??
                    BOOKING_STATUS_META.completed;
                  return (
                    <div
                      key={b.id}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E6EFF6] bg-white px-4 py-3 text-xs"
                    >
                      <div className="space-y-0.5">
                        <p className="font-bold text-[#023E8A]">
                          {b.booking_code} · {b.service_label} — {b.customer_name}
                        </p>
                        <p className="text-[#4A5872]">
                          {formatBookingDate(b.scheduled_date)}{" "}
                          {formatBookingTime(b.scheduled_time)} · {b.bike_brand}
                        </p>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="font-bold text-[#023E8A]">
                          {formatClp(b.price_clp)}
                        </span>
                        <Badge variant={meta.variant}>{meta.label}</Badge>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </section>
      )}

      {/* TAB 2: Confirmar retiro QR (T9) */}
      {activeTab === "retiro-qr" && (
        <section
          id="ws-panel-retiro-qr"
          role="tabpanel"
          aria-labelledby="ws-tab-retiro-qr"
          className="rounded-3xl border border-[#ADE8F4] bg-white p-6 shadow-[0_10px_30px_rgba(2,62,138,0.05)] sm:p-8 space-y-6"
        >
          <div className="max-w-xl space-y-2">
            <h2 className="text-xl font-bold text-[#023E8A]">
              Confirmar entrega con código QR
            </h2>
            <p className="text-sm text-[#4A5872]">
              Escanea o escribe el código de retiro presentado por el ciclista (ej.{" "}
              <code className="font-mono font-bold text-[#023E8A]">
                IB-XXXXXX-RETIRO
              </code>
              ). Al validar, se registra la entrega, se publica la pauta de desgaste en su perfil y se habilita su evaluación.
            </p>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleConfirmQr();
            }}
            className="flex flex-col gap-3 sm:flex-row sm:items-end max-w-xl"
          >
            <div className="flex-1 space-y-1.5">
              <label
                htmlFor="qr-code-input"
                className="text-xs font-bold uppercase tracking-wide text-[#023E8A]"
              >
                Código QR de retiro
              </label>
              <input
                id="qr-code-input"
                type="text"
                required
                value={qrInput}
                onChange={(e) => setQrInput(e.target.value)}
                placeholder="IB-XXXXXX-RETIRO"
                className="h-12 w-full rounded-xl border border-[#ADE8F4] bg-[#F7FBFE] px-4 font-mono text-sm font-bold uppercase text-[#023E8A]"
              />
            </div>

            <Button type="submit" size="lg" disabled={isPending}>
              <QrCode className="h-4 w-4" aria-hidden="true" />
              {isPending ? "Validando..." : "Validar retiro"}
            </Button>
          </form>

          {readyForPickupBookings.length > 0 && (
            <div className="space-y-3 border-t border-[#E6EFF6] pt-5">
              <h3 className="text-sm font-bold uppercase tracking-wider text-[#023E8A]">
                Bicicletas listas esperando retiro ({readyForPickupBookings.length})
              </h3>
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                {readyForPickupBookings.map((b) => (
                  <div
                    key={b.id}
                    className="flex items-center justify-between gap-3 rounded-2xl border border-[#ADE8F4] bg-[#F7FBFE] p-4 text-xs"
                  >
                    <div>
                      <p className="font-bold text-[#023E8A]">
                        {b.customer_name} · {b.bike_brand}
                      </p>
                      <p className="font-mono font-semibold text-[#0077B6]">
                        {b.pickup_qr_code}
                      </p>
                    </div>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => setQrInput(b.pickup_qr_code)}
                    >
                      Cargar código
                    </Button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      )}

      {/* TAB 3: Horarios y cupos (T6) */}
      {activeTab === "agenda" && (
        <section
          id="ws-panel-agenda"
          role="tabpanel"
          aria-labelledby="ws-tab-agenda"
          className="space-y-6"
        >
          <form
            onSubmit={handleSaveAgendaSettings}
            className="rounded-3xl border border-[#ADE8F4] bg-white p-6 shadow-[0_10px_30px_rgba(2,62,138,0.05)] sm:p-8 space-y-5"
          >
            <div>
              <h2 className="text-xl font-bold text-[#023E8A]">
                Capacidad diaria y anticipación mínima
              </h2>
              <p className="text-sm text-[#4A5872]">
                Controla cuántas bicicletas recibe tu taller al día y con cuántas horas de anticipación se puede reservar.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 sm:items-end max-w-2xl">
              <div className="space-y-1.5">
                <label
                  htmlFor="ws-min-advance"
                  className="text-xs font-bold uppercase tracking-wide text-[#023E8A]"
                >
                  Anticipación mínima (horas)
                </label>
                <input
                  id="ws-min-advance"
                  type="number"
                  min={0}
                  max={72}
                  value={minAdvanceHours}
                  onChange={(e) => setMinAdvanceHours(e.target.value)}
                  className="h-11 w-full rounded-xl border border-[#ADE8F4] bg-[#F7FBFE] px-3.5 text-sm"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="ws-max-daily"
                  className="text-xs font-bold uppercase tracking-wide text-[#023E8A]"
                >
                  Máximo bicis por día
                </label>
                <input
                  id="ws-max-daily"
                  type="number"
                  min={1}
                  max={100}
                  value={maxDailyBikes}
                  onChange={(e) => setMaxDailyBikes(e.target.value)}
                  className="h-11 w-full rounded-xl border border-[#ADE8F4] bg-[#F7FBFE] px-3.5 text-sm"
                />
              </div>

              <Button type="submit" size="md" disabled={isPending}>
                Guardar capacidad
              </Button>
            </div>
          </form>

          <form
            onSubmit={handleSaveOpeningHours}
            className="rounded-3xl border border-[#ADE8F4] bg-white p-6 shadow-[0_10px_30px_rgba(2,62,138,0.05)] sm:p-8 space-y-5"
          >
            <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-xl font-bold text-[#023E8A]">
                  Horario de atención al público
                </h2>
                <p className="text-sm text-[#4A5872]">
                  Se muestra en los resultados de búsqueda y en la ficha pública de tu taller para indicar si está abierto ahora.
                </p>
              </div>
              <Button
                type="submit"
                size="md"
                disabled={isPending}
                className="shrink-0 self-start sm:self-auto"
              >
                Guardar horario de atención
              </Button>
            </div>

            <div className="divide-y divide-[#E6EFF6] rounded-2xl border border-[#E6EFF6] bg-[#F7FBFE]">
              {ORDERED_DAYS.map((day) => {
                const slot = openingHoursDraft[day.key];
                const isOpenDay = Boolean(slot);
                return (
                  <div
                    key={day.key}
                    className="flex flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="flex items-center justify-between gap-3 sm:w-56">
                      <span className="text-sm font-bold text-[#023E8A]">
                        {day.label}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleToggleOpeningDay(day.key)}
                        aria-pressed={isOpenDay}
                        className={cn(
                          "cursor-pointer rounded-full border px-3 py-1 text-xs font-bold transition-colors",
                          isOpenDay
                            ? "border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100"
                            : "border-[#ADE8F4] bg-white text-[#4A5872] hover:bg-[#CAF0F8]/50"
                        )}
                      >
                        {isOpenDay ? "Abierto" : "Cerrado"}
                      </button>
                    </div>

                    {isOpenDay && slot ? (
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <label
                          htmlFor={`opening-${day.key}-open`}
                          className="font-semibold text-[#4A5872]"
                        >
                          Abre
                        </label>
                        <input
                          id={`opening-${day.key}-open`}
                          type="time"
                          required
                          value={slot.open}
                          onChange={(e) =>
                            handleChangeOpeningTime(
                              day.key,
                              "open",
                              e.target.value
                            )
                          }
                          className="h-9 rounded-xl border border-[#ADE8F4] bg-white px-2.5 text-sm font-medium text-[#0B132B]"
                        />
                        <span className="font-semibold text-[#4A5872]">a</span>
                        <label
                          htmlFor={`opening-${day.key}-close`}
                          className="font-semibold text-[#4A5872]"
                        >
                          Cierra
                        </label>
                        <input
                          id={`opening-${day.key}-close`}
                          type="time"
                          required
                          value={slot.close}
                          onChange={(e) =>
                            handleChangeOpeningTime(
                              day.key,
                              "close",
                              e.target.value
                            )
                          }
                          className="h-9 rounded-xl border border-[#ADE8F4] bg-white px-2.5 text-sm font-medium text-[#0B132B]"
                        />
                      </div>
                    ) : (
                      <p className="text-xs font-medium text-[#4A5872]">
                        Cerrado todo el día
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </form>

          <div className="rounded-3xl border border-[#ADE8F4] bg-white p-6 shadow-[0_10px_30px_rgba(2,62,138,0.05)] sm:p-8 space-y-5">
            <h2 className="text-xl font-bold text-[#023E8A]">
              Bloques horarios de recepción semanal
            </h2>

            <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
              {WEEKDAYS.map((day) => (
                <div
                  key={day.dow}
                  className="rounded-2xl border border-[#E6EFF6] bg-[#F7FBFE] p-4 space-y-3"
                >
                  <p className="text-sm font-bold text-[#023E8A]">{day.label}</p>
                  <div className="flex flex-wrap gap-2">
                    {DEFAULT_SLOT_TIMES.map((timeLabel) => {
                      const existing = schedules.find(
                        (s) =>
                          s.day_of_week === day.dow &&
                          s.slot_time.slice(0, 5) === timeLabel
                      );
                      const isActive = Boolean(existing?.active);
                      return (
                        <button
                          key={timeLabel}
                          type="button"
                          disabled={isPending}
                          onClick={() =>
                            handleToggleSlot(day.dow, timeLabel, !isActive)
                          }
                          className={cn(
                            "min-h-[38px] rounded-xl border px-3 py-1.5 text-xs font-semibold cursor-pointer transition-colors",
                            isActive
                              ? "border-[#023E8A] bg-[#023E8A] text-white"
                              : "border-[#ADE8F4] bg-white text-[#4A5872]"
                          )}
                        >
                          <Clock className="mr-1 inline h-3 w-3" aria-hidden="true" />
                          {timeLabel}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-3xl border border-[#ADE8F4] bg-white p-6 shadow-[0_10px_30px_rgba(2,62,138,0.05)] sm:p-8 space-y-5">
            <div>
              <h2 className="text-xl font-bold text-[#023E8A]">
                Días bloqueados (feriados o vacaciones)
              </h2>
              <p className="text-sm text-[#4A5872]">
                No se pueden bloquear días que ya tengan reservas activas.
              </p>
            </div>

            <form
              onSubmit={handleAddBlockedDate}
              className="flex flex-col gap-3 sm:flex-row sm:items-end max-w-2xl"
            >
              <div className="space-y-1.5">
                <label
                  htmlFor="ws-block-date"
                  className="text-xs font-bold uppercase tracking-wide text-[#023E8A]"
                >
                  Fecha
                </label>
                <input
                  id="ws-block-date"
                  type="date"
                  required
                  value={blockDateInput}
                  onChange={(e) => setBlockDateInput(e.target.value)}
                  className="h-11 rounded-xl border border-[#ADE8F4] bg-[#F7FBFE] px-3 text-sm"
                />
              </div>
              <div className="flex-1 space-y-1.5">
                <label
                  htmlFor="ws-block-reason"
                  className="text-xs font-bold uppercase tracking-wide text-[#023E8A]"
                >
                  Motivo (opcional)
                </label>
                <input
                  id="ws-block-reason"
                  type="text"
                  value={blockReasonInput}
                  onChange={(e) => setBlockReasonInput(e.target.value)}
                  placeholder="Ej: Feriado o inventario"
                  className="h-11 w-full rounded-xl border border-[#ADE8F4] bg-[#F7FBFE] px-3.5 text-sm"
                />
              </div>
              <Button type="submit" variant="outline" size="md" disabled={isPending}>
                <CalendarX2 className="h-4 w-4" aria-hidden="true" />
                Bloquear fecha
              </Button>
            </form>

            {blockedDates.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {blockedDates.map((bd) => (
                  <div
                    key={bd.id}
                    className="inline-flex items-center gap-2 rounded-full border border-[#ADE8F4] bg-[#F7FBFE] px-3.5 py-1.5 text-xs text-[#023E8A]"
                  >
                    <span>
                      <strong>{formatBookingDate(bd.blocked_date)}</strong>
                      {bd.reason ? ` · ${bd.reason}` : ""}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleRemoveBlockedDate(bd.blocked_date)}
                      aria-label={`Quitar bloqueo ${bd.blocked_date}`}
                      className="text-rose-700 hover:text-rose-900 cursor-pointer"
                    >
                      <X className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      )}

      {/* TAB 4: Servicios y tarifas (T3) */}
      {activeTab === "servicios" && (
        <section
          id="ws-panel-servicios"
          role="tabpanel"
          aria-labelledby="ws-tab-servicios"
          className="space-y-5"
        >
          <div>
            <h2 className="text-xl font-bold text-[#023E8A]">
              Catálogo de servicios y tarifas fijas (IVA incluido)
            </h2>
            <p className="text-sm text-[#4A5872]">
              Activa o actualiza los precios y plazos de entrega publicados en el buscador.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {SERVICES.map((svc) => {
              const draft = serviceDrafts[svc.slug];
              return (
                <article
                  key={svc.slug}
                  className="rounded-3xl border border-[#ADE8F4] bg-white p-5 shadow-[0_8px_24px_rgba(2,62,138,0.04)] space-y-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-xs font-bold uppercase tracking-wide text-[#0077B6]">
                        {svc.category}
                      </p>
                      <h3 className="text-base font-bold text-[#023E8A]">{svc.label}</h3>
                    </div>

                    <label className="inline-flex items-center gap-2 text-xs font-bold text-[#023E8A] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={draft.active}
                        onChange={(e) =>
                          setServiceDrafts((prev) => ({
                            ...prev,
                            [svc.slug]: {
                              ...prev[svc.slug],
                              active: e.target.checked,
                            },
                          }))
                        }
                        className="h-4 w-4 rounded accent-[#023E8A]"
                      />
                      Activo
                    </label>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label
                        htmlFor={`svc-price-${svc.slug}`}
                        className="text-[11px] font-bold text-[#023E8A]"
                      >
                        Precio CLP
                      </label>
                      <input
                        id={`svc-price-${svc.slug}`}
                        type="number"
                        min={1000}
                        step={500}
                        value={draft.price}
                        onChange={(e) =>
                          setServiceDrafts((prev) => ({
                            ...prev,
                            [svc.slug]: {
                              ...prev[svc.slug],
                              price: e.target.value,
                            },
                          }))
                        }
                        className="h-10 w-full rounded-xl border border-[#ADE8F4] bg-[#F7FBFE] px-3 text-sm"
                      />
                    </div>

                    <div className="space-y-1">
                      <label
                        htmlFor={`svc-delivery-${svc.slug}`}
                        className="text-[11px] font-bold text-[#023E8A]"
                      >
                        Entrega estimada
                      </label>
                      <select
                        id={`svc-delivery-${svc.slug}`}
                        value={draft.delivery}
                        onChange={(e) =>
                          setServiceDrafts((prev) => ({
                            ...prev,
                            [svc.slug]: {
                              ...prev[svc.slug],
                              delivery: e.target.value,
                            },
                          }))
                        }
                        className="h-10 w-full rounded-xl border border-[#ADE8F4] bg-[#F7FBFE] px-2.5 text-sm"
                      >
                        <option value="En el día">En el día</option>
                        <option value="24 horas">24 horas</option>
                        <option value="48 horas">48 horas</option>
                      </select>
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label
                      htmlFor={`svc-inc-${svc.slug}`}
                      className="text-[11px] font-bold text-[#023E8A]"
                    >
                      Qué incluye (máx. 200 caracteres)
                    </label>
                    <input
                      id={`svc-inc-${svc.slug}`}
                      type="text"
                      maxLength={200}
                      value={draft.includes}
                      onChange={(e) =>
                        setServiceDrafts((prev) => ({
                          ...prev,
                          [svc.slug]: {
                            ...prev[svc.slug],
                            includes: e.target.value,
                          },
                        }))
                      }
                      className="h-10 w-full rounded-xl border border-[#ADE8F4] bg-[#F7FBFE] px-3 text-xs"
                    />
                  </div>

                  <div className="flex items-center justify-between pt-1">
                    <span className="inline-flex items-center gap-1 text-xs text-[#4A5872]">
                      <Star className="h-3.5 w-3.5 text-[#0077B6]" aria-hidden="true" />
                      {formatClp(Number(draft.price) || 0)} IVA incl.
                    </span>
                    <Button
                      type="button"
                      size="sm"
                      disabled={isPending}
                      onClick={() => handleSaveService(svc.slug)}
                    >
                      Guardar servicio
                    </Button>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      )}

      {/* TAB 5: Pagos Mercado Pago Split directo */}
      {activeTab === "pagos" && (
        <section
          id="ws-panel-pagos"
          role="tabpanel"
          aria-labelledby="ws-tab-pagos"
          className="space-y-6"
        >
          <div className="rounded-3xl border border-[#ADE8F4] bg-white p-6 shadow-[0_8px_24px_rgba(2,62,138,0.05)] sm:p-8 space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#E6EFF6] pb-5">
              <div className="space-y-1">
                <h2 className="text-xl font-bold text-[#023E8A]">
                  Mercado Pago Split directo
                </h2>
                <p className="text-sm text-[#4A5872]">
                  Al vincular tu cuenta de Mercado Pago, los cobros de reservas ingresan directamente a tu cuenta descontando la comisión de icibici ({workshop.commission_rate_pct}%).
                </p>
              </div>
              <Badge variant={workshop.mp_connected ? "success" : "warning"}>
                {workshop.mp_connected ? "Conectado" : "No vinculado"}
              </Badge>
            </div>

            {workshop.mp_connected ? (
              <div className="space-y-4">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <div className="rounded-2xl bg-[#F7FBFE] p-4">
                    <p className="text-xs font-bold uppercase tracking-wide text-[#4A5872]">
                      Cuenta Mercado Pago
                    </p>
                    <p className="mt-1 font-mono text-sm font-bold text-[#023E8A]">
                      {workshop.mp_account_id || "Vinculada"}
                    </p>
                  </div>
                  <div className="rounded-2xl bg-[#F7FBFE] p-4">
                    <p className="text-xs font-bold uppercase tracking-wide text-[#4A5872]">
                      Modo
                    </p>
                    <p className="mt-1 text-sm font-bold text-[#023E8A]">
                      {workshop.mp_live_mode ? "Producción (Live)" : "Sandbox / Pruebas"}
                    </p>
                  </div>
                  <div className="rounded-2xl bg-[#F7FBFE] p-4">
                    <p className="text-xs font-bold uppercase tracking-wide text-[#4A5872]">
                      Comisión icibici
                    </p>
                    <p className="mt-1 text-sm font-bold text-[#023E8A]">
                      {workshop.commission_rate_pct}% por reserva
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  {mpOAuthConfigured && (
                    <a
                      href="/api/mercadopago/oauth/start"
                      className={cn(
                        buttonVariants({ variant: "outline", size: "md" })
                      )}
                    >
                      Reautorizar cuenta MP
                      <ExternalLink className="h-4 w-4" aria-hidden="true" />
                    </a>
                  )}
                  <Button
                    type="button"
                    variant="ghost"
                    size="md"
                    disabled={isPending}
                    onClick={() => {
                      setFeedback({});
                      startTransition(async () => {
                        const res = await disconnectWorkshopMpAction(workshop.id);
                        setFeedback(res);
                        if (res.success) router.refresh();
                      });
                    }}
                    className="text-rose-700 hover:bg-rose-50 hover:text-rose-800"
                  >
                    <Link2Off className="h-4 w-4" aria-hidden="true" />
                    Desvincular cuenta
                  </Button>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="rounded-2xl border border-[#ADE8F4] bg-[#F7FBFE] p-4 text-sm text-[#0B132B]">
                  Mientras tu taller no esté vinculado a Mercado Pago o falten credenciales de plataforma, las reservas seguirán operando en modo confirmado sin cobro en tarjeta.
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <a
                    href="/api/mercadopago/oauth/start"
                    className={cn(
                      buttonVariants({ variant: "primary", size: "md" })
                    )}
                  >
                    <CreditCard className="h-4 w-4" aria-hidden="true" />
                    Conectar con Mercado Pago
                    <ExternalLink className="h-4 w-4" aria-hidden="true" />
                  </a>
                  {!mpOAuthConfigured && (
                    <span className="text-xs font-medium text-[#4A5872]">
                      Requiere configurar las variables OAuth de Mercado Pago en el servidor.
                    </span>
                  )}
                </div>
              </div>
            )}
          </div>
        </section>
      )}

      {/* T8 Modal: Close service with component wear checklist */}
      {closingBooking && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="t8-modal-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setClosingBooking(null);
          }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#023E8A]/55 p-4 backdrop-blur-sm"
        >
          <div
            ref={modalRef}
            className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-[#ADE8F4] bg-white p-6 shadow-2xl sm:p-8 space-y-5"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-[#0077B6]">
                  Cerrar servicio · {closingBooking.booking_code}
                </p>
                <h2 id="t8-modal-title" className="text-xl font-extrabold text-[#023E8A]">
                  Pauta de componentes — {closingBooking.bike_brand}
                </h2>
                <p className="text-xs text-[#4A5872]">
                  Ciclista: {closingBooking.customer_name} · QR a activar:{" "}
                  <strong className="font-mono">{closingBooking.pickup_qr_code}</strong>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setClosingBooking(null)}
                aria-label="Cerrar ventana"
                className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-[#ADE8F4] text-[#4A5872] cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <form onSubmit={handleCloseServiceSubmit} className="space-y-4">
              <div className="space-y-3">
                {checklistState.map((item, idx) => (
                  <div
                    key={item.component_key}
                    className="flex flex-col justify-between gap-3 rounded-2xl border border-[#E6EFF6] bg-[#F7FBFE] p-3.5 sm:flex-row sm:items-center"
                  >
                    <p className="text-sm font-bold text-[#023E8A]">
                      {item.component_label}
                    </p>
                    <div className="flex flex-wrap items-center gap-2">
                      {(
                        [
                          { key: "bien", label: "Bien" },
                          { key: "revisar_pronto", label: "Revisar pronto" },
                          { key: "cambiar_ahora", label: "Cambiar ahora" },
                        ] as const
                      ).map((st) => {
                        const selected = item.status === st.key;
                        return (
                          <button
                            key={st.key}
                            type="button"
                            onClick={() =>
                              setChecklistState((prev) =>
                                prev.map((row, i) =>
                                  i === idx ? { ...row, status: st.key } : row
                                )
                              )
                            }
                            className={cn(
                              "min-h-[36px] rounded-full border px-3 py-1 text-xs font-semibold cursor-pointer",
                              selected && st.key === "bien"
                                ? "border-emerald-600 bg-emerald-600 text-white"
                                : selected && st.key === "revisar_pronto"
                                  ? "border-amber-600 bg-amber-500 text-white"
                                  : selected && st.key === "cambiar_ahora"
                                    ? "border-rose-600 bg-rose-600 text-white"
                                    : "border-[#ADE8F4] bg-white text-[#4A5872]"
                            )}
                          >
                            {st.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="t8-mechanic-notes"
                  className="text-xs font-bold uppercase tracking-wide text-[#023E8A]"
                >
                  Observaciones técnicas para el ciclista (opcional)
                </label>
                <textarea
                  id="t8-mechanic-notes"
                  rows={2}
                  value={mechanicNotes}
                  onChange={(e) => setMechanicNotes(e.target.value)}
                  placeholder="Ej: Se reguló cambio trasero y se recomienda cambiar cadena en los próximos 500 km."
                  className="w-full rounded-xl border border-[#ADE8F4] bg-[#F7FBFE] p-3 text-sm text-[#0B132B]"
                />
              </div>

              <div className="flex justify-end gap-3 border-t border-[#E6EFF6] pt-4">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setClosingBooking(null)}
                >
                  Cancelar
                </Button>
                <Button type="submit" disabled={isPending}>
                  {isPending
                    ? "Cerrando servicio..."
                    : "Cerrar caso y habilitar QR"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
