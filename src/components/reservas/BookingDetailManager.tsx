"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  Bike,
  Calendar,
  CalendarClock,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  CreditCard,
  Download,
  ExternalLink,
  MapPin,
  Phone,
  QrCode,
  Star,
  UserPlus,
  Wrench,
  X,
  XCircle,
} from "lucide-react";
import {
  BIKE_TYPES,
  BRAKE_LABELS,
  COMMUNES,
  DRIVETRAIN_LABELS,
  EVALUATION_DIMENSIONS,
  formatClp,
} from "@/lib/catalog";
import {
  BOOKING_STATUS_META,
  canModifyFree,
  formatBookingDate,
  formatBookingTime,
  type BookingStatus,
} from "@/lib/bookings";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { AvailableSlotOption } from "@/components/reservar/BookingFlowClient";
import {
  cancelBookingAction,
  claimGuestBookingAction,
  rescheduleBookingAction,
  submitWorkshopReviewAction,
} from "@/app/mi-reserva/[token]/actions";

export interface BookingTokenRecord {
  id: number;
  booking_code: string;
  guest_token: string;
  workshop_id: number;
  workshop_slug: string;
  workshop_name: string;
  workshop_address: string;
  workshop_commune_slug: string;
  workshop_phone: string | null;
  service_slug: string;
  service_label: string;
  price_clp: number;
  estimated_delivery: string;
  scheduled_date: string;
  scheduled_time: string;
  scheduled_at: string;
  user_id: string | null;
  customer_name: string;
  customer_email: string;
  customer_phone: string;
  preferred_notification_channel: string;
  bike_brand: string;
  bike_model: string | null;
  bike_type_slug: string;
  bike_brake_type: string;
  bike_drivetrain_type: string;
  notes: string | null;
  payment_method: string;
  payment_status: string;
  status: string;
  reschedule_count: number;
  pickup_qr_code: string;
  cancelled_at: string | null;
  cancellation_refund_pct: number | null;
  mp_init_point?: string | null;
  mp_payment_status?: string | null;
  payment_expires_at?: string | null;
}

export interface BookingReportPayload {
  mechanic_notes?: string | null;
  items?: {
    component_key: string;
    component_label: string;
    status: "bien" | "revisar_pronto" | "cambiar_ahora";
    note?: string | null;
  }[];
  review?: {
    id: number;
    punctuality: number;
    response_time: number;
    work_quality: number;
    kindness: number;
    trust: number;
    overall_rating: number;
    comment: string | null;
  } | null;
}

interface BookingDetailManagerProps {
  booking: BookingTokenRecord;
  pickupQrDataUrl: string;
  availableSlots: AvailableSlotOption[];
  report: {
    mechanic_notes: string | null;
    items: NonNullable<BookingReportPayload["items"]>;
    review: BookingReportPayload["review"];
  };
  isNew: boolean;
  paymentReturnStatus?: string;
  isSignedIn: boolean;
}

function useAccessibleDialog(open: boolean, onClose: () => void) {
  const ref = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    if (!open) return;
    const prev = document.activeElement as HTMLElement | null;
    const first = ref.current?.querySelector<HTMLElement>(
      "button, select, input, a[href], [tabindex]:not([tabindex='-1'])"
    );
    first?.focus();

    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        onClose();
        return;
      }
      if (e.key === "Tab" && ref.current) {
        const focusables = ref.current.querySelectorAll<HTMLElement>(
          "button, select, input, a[href], [tabindex]:not([tabindex='-1'])"
        );
        if (focusables.length === 0) return;
        const f = focusables[0];
        const l = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === f) {
          e.preventDefault();
          l.focus();
        } else if (!e.shiftKey && document.activeElement === l) {
          e.preventDefault();
          f.focus();
        }
      }
    }

    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      prev?.focus();
    };
  }, [open, onClose]);

  return ref;
}

export function BookingDetailManager({
  booking,
  pickupQrDataUrl,
  availableSlots,
  report,
  isNew,
  paymentReturnStatus,
  isSignedIn,
}: BookingDetailManagerProps) {
  const router = useRouter();
  const [copiedLink, setCopiedLink] = React.useState(false);
  const [rescheduleOpen, setRescheduleOpen] = React.useState(false);
  const [cancelOpen, setCancelOpen] = React.useState(false);
  const [scores, setScores] = React.useState<Record<string, number>>({
    punctuality: 5,
    response_time: 5,
    work_quality: 5,
    kindness: 5,
    trust: 5,
  });
  const [reviewComment, setReviewComment] = React.useState("");
  const [feedback, setFeedback] = React.useState<{
    error?: string;
    success?: string;
  }>({});
  const [isPending, startTransition] = React.useTransition();

  const rescheduleSlots = React.useMemo(
    () =>
      availableSlots.filter(
        (s) =>
          s.is_available &&
          s.remaining_capacity > 0 &&
          !(
            s.slot_date === booking.scheduled_date &&
            s.slot_time.slice(0, 5) === booking.scheduled_time.slice(0, 5)
          )
      ),
    [availableSlots, booking.scheduled_date, booking.scheduled_time]
  );

  const groupedDates = React.useMemo(() => {
    const map = new Map<string, AvailableSlotOption[]>();
    for (const slot of rescheduleSlots) {
      const list = map.get(slot.slot_date) ?? [];
      list.push(slot);
      map.set(slot.slot_date, list);
    }
    return Array.from(map.entries()).map(([date, slots]) => ({ date, slots }));
  }, [rescheduleSlots]);

  const [newDate, setNewDate] = React.useState<string>(groupedDates[0]?.date ?? "");
  const [newTime, setNewTime] = React.useState<string>(
    groupedDates[0]?.slots[0]?.slot_time ?? ""
  );

  const closeReschedule = React.useCallback(() => setRescheduleOpen(false), []);
  const closeCancel = React.useCallback(() => setCancelOpen(false), []);
  const rescheduleDialogRef = useAccessibleDialog(rescheduleOpen, closeReschedule);
  const cancelDialogRef = useAccessibleDialog(cancelOpen, closeCancel);

  const statusMeta =
    BOOKING_STATUS_META[booking.status as BookingStatus] ??
    BOOKING_STATUS_META.confirmed;
  const communeLabel =
    COMMUNES.find((c) => c.slug === booking.workshop_commune_slug)?.label ??
    booking.workshop_commune_slug;
  const bikeTypeLabel =
    BIKE_TYPES.find((t) => t.slug === booking.bike_type_slug)?.label ??
    booking.bike_type_slug;

  const isConfirmed = booking.status === "confirmed";
  const isPendingPayment = booking.status === "pending_payment";
  const canCancelBooking = isConfirmed || isPendingPayment;
  const freeWindowOpen = canModifyFree(booking.scheduled_at);
  const canReschedule =
    isConfirmed && booking.reschedule_count < 1 && freeWindowOpen;

  function handleCopyLink() {
    if (typeof window === "undefined") return;
    const shareUrl = `${window.location.origin}/mi-reserva/${booking.guest_token}`;
    navigator.clipboard?.writeText(shareUrl);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2500);
  }

  function handleConfirmReschedule() {
    setFeedback({});
    startTransition(async () => {
      const res = await rescheduleBookingAction({
        bookingId: booking.id,
        guestToken: booking.guest_token,
        newDate,
        newTime,
      });
      setFeedback(res);
      if (res.success) {
        setRescheduleOpen(false);
        router.refresh();
      }
    });
  }

  function handleConfirmCancel() {
    setFeedback({});
    startTransition(async () => {
      const res = await cancelBookingAction({
        bookingId: booking.id,
        guestToken: booking.guest_token,
      });
      setFeedback(res);
      if (res.success) {
        setCancelOpen(false);
        router.refresh();
      }
    });
  }

  function handleClaimBooking() {
    setFeedback({});
    startTransition(async () => {
      const res = await claimGuestBookingAction(booking.guest_token);
      setFeedback(res);
      if (res.success) {
        router.refresh();
      }
    });
  }

  function handleReviewSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFeedback({});
    startTransition(async () => {
      const res = await submitWorkshopReviewAction({
        bookingId: booking.id,
        guestToken: booking.guest_token,
        punctuality: scores.punctuality ?? 5,
        responseTime: scores.response_time ?? 5,
        workQuality: scores.work_quality ?? 5,
        kindness: scores.kindness ?? 5,
        trust: scores.trust ?? 5,
        comment: reviewComment,
      });
      setFeedback(res);
      if (res.success) {
        router.refresh();
      }
    });
  }

  const currentDateGroup = groupedDates.find((d) => d.date === newDate);

  return (
    <div className="space-y-6">
      {isNew && (
        <div className="flex items-start gap-3 rounded-3xl border border-emerald-200 bg-emerald-50 p-5 text-emerald-950">
          <CheckCircle2
            className="mt-0.5 h-6 w-6 shrink-0 text-emerald-600"
            aria-hidden="true"
          />
          <div className="space-y-1">
            <p className="text-base font-extrabold">
              ¡Reserva confirmada! Código {booking.booking_code}
            </p>
            <p className="text-sm text-emerald-900">
              Guarda este enlace para ver tu código QR de retiro, reagendar hasta 24 h antes o cancelar si lo necesitas.
            </p>
          </div>
        </div>
      )}

      {paymentReturnStatus === "aprobado" && isConfirmed && (
        <div className="flex items-start gap-3 rounded-3xl border border-emerald-200 bg-emerald-50 p-5 text-emerald-950">
          <CheckCircle2
            className="mt-0.5 h-6 w-6 shrink-0 text-emerald-600"
            aria-hidden="true"
          />
          <div className="space-y-1">
            <p className="text-base font-extrabold">
              ¡Pago aprobado en Mercado Pago! Reserva {booking.booking_code} confirmada
            </p>
            <p className="text-sm text-emerald-900">
              Tu pago fue acreditado correctamente. Presenta tu código QR cuando retires tu bicicleta.
            </p>
          </div>
        </div>
      )}

      {paymentReturnStatus === "aprobado" && isPendingPayment && (
        <div className="flex items-start gap-3 rounded-3xl border border-amber-200 bg-amber-50 p-5 text-amber-950">
          <Clock
            className="mt-0.5 h-6 w-6 shrink-0 text-amber-600"
            aria-hidden="true"
          />
          <div className="space-y-1">
            <p className="text-base font-extrabold">
              Confirmando tu pago con Mercado Pago...
            </p>
            <p className="text-sm text-amber-900">
              Recibimos tu retorno desde Mercado Pago. En unos segundos el webhook actualizará tu reserva a confirmada.
            </p>
          </div>
        </div>
      )}

      {paymentReturnStatus === "pendiente" && isPendingPayment && (
        <div className="flex items-start gap-3 rounded-3xl border border-amber-200 bg-amber-50 p-5 text-amber-950">
          <Clock
            className="mt-0.5 h-6 w-6 shrink-0 text-amber-600"
            aria-hidden="true"
          />
          <div className="space-y-1">
            <p className="text-base font-extrabold">
              Pago pendiente de acreditación
            </p>
            <p className="text-sm text-amber-900">
              Apenas Mercado Pago acredite el cobro, confirmaremos tu hora automáticamente.
            </p>
          </div>
        </div>
      )}

      {paymentReturnStatus === "rechazado" && isPendingPayment && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-3xl border border-rose-200 bg-rose-50 p-5 text-rose-950"
        >
          <AlertTriangle
            className="mt-0.5 h-6 w-6 shrink-0 text-rose-600"
            aria-hidden="true"
          />
          <div className="space-y-1">
            <p className="text-base font-extrabold">
              El pago no se pudo completar
            </p>
            <p className="text-sm text-rose-900">
              Tu cupo sigue retenido temporalmente. Puedes reintentar el pago en Mercado Pago o cancelar para liberar el bloque.
            </p>
          </div>
        </div>
      )}

      {isPendingPayment && booking.mp_init_point && (
        <div className="flex flex-col justify-between gap-4 rounded-3xl border border-[#0077B6]/35 bg-[#CAF0F8]/35 p-5 sm:flex-row sm:items-center">
          <div className="space-y-1">
            <p className="text-sm font-extrabold text-[#023E8A]">
              Completa tu pago para confirmar la hora
            </p>
            <p className="text-xs text-[#4A5872]">
              El bloque queda retenido por hasta 30 minutos mientras completas el checkout seguro en Mercado Pago.
            </p>
          </div>
          <a
            href={booking.mp_init_point}
            className={cn(
              buttonVariants({ variant: "primary", size: "md" }),
              "shrink-0"
            )}
          >
            <CreditCard className="h-4 w-4" aria-hidden="true" />
            Completar pago en Mercado Pago
            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
          </a>
        </div>
      )}

      {feedback.error && (
        <div
          role="alert"
          className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm font-medium text-rose-900"
        >
          {feedback.error}
        </div>
      )}

      {feedback.success && (
        <div className="flex items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-medium text-emerald-900">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
          <span>{feedback.success}</span>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left 8 cols: Reservation details */}
        <section className="rounded-3xl border border-[#ADE8F4] bg-white p-6 shadow-[0_12px_36px_rgba(2,62,138,0.06)] sm:p-8 lg:col-span-8 space-y-6">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#E6EFF6] pb-5">
            <div className="space-y-1">
              <p className="text-xs font-bold uppercase tracking-wider text-[#0077B6]">
                Reserva {booking.booking_code}
              </p>
              <h1 className="text-2xl font-extrabold text-[#023E8A] sm:text-3xl">
                {booking.service_label}
              </h1>
              <p className="text-sm text-[#4A5872]">{statusMeta.description}</p>
            </div>
            <Badge variant={statusMeta.variant} className="text-xs px-3 py-1">
              {statusMeta.label}
            </Badge>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="rounded-2xl bg-[#F7FBFE] p-4 space-y-1.5">
              <p className="text-xs font-bold uppercase tracking-wide text-[#023E8A]">
                Fecha y hora de recepción
              </p>
              <p className="flex items-center gap-2 text-base font-bold text-[#0B132B]">
                <Calendar className="h-4 w-4 text-[#0077B6]" aria-hidden="true" />
                {formatBookingDate(booking.scheduled_date)} ·{" "}
                {formatBookingTime(booking.scheduled_time)}
              </p>
              <p className="flex items-center gap-1.5 text-xs text-[#4A5872]">
                <Clock className="h-3.5 w-3.5 text-[#0077B6]" aria-hidden="true" />
                Entrega estimada: {booking.estimated_delivery}
              </p>
            </div>

            <div className="rounded-2xl bg-[#F7FBFE] p-4 space-y-1.5">
              <p className="text-xs font-bold uppercase tracking-wide text-[#023E8A]">
                Taller asignado
              </p>
              <p className="text-base font-bold text-[#0B132B]">
                {booking.workshop_name}
              </p>
              <p className="flex items-center gap-1.5 text-xs text-[#4A5872]">
                <MapPin className="h-3.5 w-3.5 shrink-0 text-[#0077B6]" aria-hidden="true" />
                {booking.workshop_address} · {communeLabel}
              </p>
              {booking.workshop_phone && (
                <p className="flex items-center gap-1.5 text-xs text-[#4A5872]">
                  <Phone className="h-3.5 w-3.5 shrink-0 text-[#0077B6]" aria-hidden="true" />
                  {booking.workshop_phone}
                </p>
              )}
            </div>
          </div>

          <div className="rounded-2xl border border-[#E6EFF6] p-4 space-y-2">
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-2">
                <Bike className="h-4 w-4 text-[#0077B6]" aria-hidden="true" />
                <p className="text-sm font-bold text-[#023E8A]">
                  {booking.bike_brand}
                  {booking.bike_model ? ` ${booking.bike_model}` : ""} ·{" "}
                  {bikeTypeLabel}
                </p>
              </div>
              <p className="font-[family-name:var(--font-display)] text-lg font-extrabold text-[#023E8A]">
                {formatClp(booking.price_clp)}
              </p>
            </div>
            <p className="text-xs text-[#4A5872]">
              Frenos:{" "}
              {BRAKE_LABELS[booking.bike_brake_type] ?? booking.bike_brake_type} ·
              Transmisión:{" "}
              {DRIVETRAIN_LABELS[booking.bike_drivetrain_type] ??
                booking.bike_drivetrain_type}
            </p>
            <p className="text-xs text-[#4A5872]">
              Medio de pago:{" "}
              <span className="font-semibold text-[#023E8A]">
                {booking.payment_method === "debito"
                  ? "Tarjeta de débito (Redcompra / Webpay)"
                  : booking.payment_method === "credito"
                    ? "Tarjeta de crédito"
                    : booking.payment_method}
              </span>{" "}
              · Estado:{" "}
              <span className="font-semibold text-[#023E8A]">
                {booking.payment_status === "paid"
                  ? "Pagado en línea"
                  : booking.payment_status === "simulated_paid"
                    ? "Confirmada (pago en modo prueba)"
                    : booking.payment_status === "pending"
                      ? "Pago pendiente"
                      : booking.payment_status === "refunded"
                        ? "Reembolsado"
                        : booking.payment_status === "failed"
                          ? "Pago rechazado"
                          : booking.payment_status}
              </span>
            </p>
            {booking.notes && (
              <p className="text-xs text-[#4A5872]">
                Nota para el mecánico: {booking.notes}
              </p>
            )}
          </div>

          {booking.status === "cancelled_by_customer" && (
            <div className="rounded-2xl border border-[#ADE8F4] bg-[#F7FBFE] p-4 text-xs text-[#023E8A]">
              Reserva cancelada. Reembolso registrado:{" "}
              <strong>{booking.cancellation_refund_pct ?? 100}%</strong> sobre el valor pagado.
            </div>
          )}

          {/* Action buttons */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E6EFF6] pt-5">
            <div className="flex flex-wrap gap-2.5">
              {isConfirmed && (
                <Button
                  type="button"
                  variant="outline"
                  size="md"
                  disabled={!canReschedule || groupedDates.length === 0}
                  onClick={() => setRescheduleOpen(true)}
                >
                  <CalendarClock className="h-4 w-4" aria-hidden="true" />
                  Reagendar hora ({booking.reschedule_count}/1 usado)
                </Button>
              )}

              {canCancelBooking && (
                <Button
                  type="button"
                  variant="ghost"
                  size="md"
                  onClick={() => setCancelOpen(true)}
                  className="text-rose-700 hover:bg-rose-50 hover:text-rose-800"
                >
                  <XCircle className="h-4 w-4" aria-hidden="true" />
                  {isPendingPayment ? "Liberar reserva pendiente" : "Cancelar reserva"}
                </Button>
              )}
            </div>

            <Button type="button" variant="outline" size="sm" onClick={handleCopyLink}>
              {copiedLink ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                  Enlace copiado
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  Copiar enlace de reserva
                </>
              )}
            </Button>
          </div>

          {isConfirmed && !canReschedule && (
            <p className="text-xs text-[#4A5872]">
              {booking.reschedule_count >= 1
                ? "Ya utilizaste el reagendamiento único sin costo incluido en esta reserva."
                : "Faltan menos de 24 horas para tu cita; el reagendamiento sin costo ya cerró."}
            </p>
          )}

          {/* T8 Mechanic component report */}
          {(report.items.length > 0 || report.mechanic_notes) && (
            <div className="border-t border-[#E6EFF6] pt-6 space-y-4">
              <div className="flex items-center gap-2">
                <Wrench className="h-4 w-4 text-[#0077B6]" aria-hidden="true" />
                <h2 className="text-lg font-bold text-[#023E8A]">
                  Informe técnico del taller
                </h2>
              </div>

              {report.mechanic_notes && (
                <p className="rounded-2xl bg-[#F7FBFE] px-4 py-3 text-sm text-[#0B132B]">
                  {report.mechanic_notes}
                </p>
              )}

              {report.items.length > 0 && (
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {report.items.map((item) => (
                    <div
                      key={item.component_key}
                      className="flex items-center justify-between gap-2 rounded-2xl border border-[#E6EFF6] bg-white px-4 py-3 text-xs"
                    >
                      <span className="font-bold text-[#023E8A]">
                        {item.component_label}
                      </span>
                      <Badge
                        variant={
                          item.status === "cambiar_ahora"
                            ? "danger"
                            : item.status === "revisar_pronto"
                              ? "warning"
                              : "success"
                        }
                      >
                        {item.status === "cambiar_ahora"
                          ? "Cambiar ahora"
                          : item.status === "revisar_pronto"
                            ? "Revisar pronto"
                            : "Bien"}
                      </Badge>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* B4 Verified 5-dimension evaluation after completion */}
          {booking.status === "completed" && (
            <div className="border-t border-[#E6EFF6] pt-6 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Star className="h-4 w-4 text-[#0077B6]" aria-hidden="true" />
                  <h2 className="text-lg font-bold text-[#023E8A]">
                    Evaluación verificada del taller
                  </h2>
                </div>
                {report.review && (
                  <Badge variant="ice">
                    Promedio {Number(report.review.overall_rating).toFixed(1)} / 5
                  </Badge>
                )}
              </div>

              {report.review ? (
                <div className="rounded-2xl border border-[#ADE8F4] bg-[#F7FBFE] p-4 space-y-3">
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {EVALUATION_DIMENSIONS.map((dim) => {
                      const val =
                        report.review?.[
                          dim.key as keyof NonNullable<BookingReportPayload["review"]>
                        ];
                      return (
                        <div
                          key={dim.key}
                          className="flex items-center justify-between rounded-xl bg-white px-3 py-2 text-xs"
                        >
                          <span className="font-semibold text-[#023E8A]">
                            {dim.label}
                          </span>
                          <span className="font-bold text-[#0077B6]">
                            {String(val)} / 5
                          </span>
                        </div>
                      );
                    })}
                  </div>
                  {report.review.comment && (
                    <p className="text-xs italic text-[#4A5872]">
                      &ldquo;{report.review.comment}&rdquo;
                    </p>
                  )}
                </div>
              ) : (
                <form
                  onSubmit={handleReviewSubmit}
                  className="rounded-2xl border border-[#ADE8F4] bg-[#F7FBFE] p-5 space-y-4"
                >
                  <p className="text-xs text-[#4A5872]">
                    Tu bicicleta ya fue entregada con código QR. Evalúa del 1 al 5 cómo fue tu experiencia en <strong>{booking.workshop_name}</strong>:
                  </p>

                  <div className="space-y-3">
                    {EVALUATION_DIMENSIONS.map((dim) => {
                      const currentScore = scores[dim.key] ?? 5;
                      return (
                        <div
                          key={dim.key}
                          className="flex flex-col justify-between gap-2 rounded-xl bg-white px-4 py-3 sm:flex-row sm:items-center"
                        >
                          <div>
                            <p className="text-sm font-bold text-[#023E8A]">
                              {dim.label}
                            </p>
                            <p className="text-xs text-[#4A5872]">{dim.description}</p>
                          </div>
                          <div className="flex gap-1.5">
                            {[1, 2, 3, 4, 5].map((n) => (
                              <button
                                key={n}
                                type="button"
                                aria-label={`${dim.label}: ${n}`}
                                onClick={() =>
                                  setScores((prev) => ({ ...prev, [dim.key]: n }))
                                }
                                className={cn(
                                  "h-9 w-9 rounded-lg border text-xs font-bold cursor-pointer transition-colors",
                                  currentScore === n
                                    ? "border-[#023E8A] bg-[#023E8A] text-white"
                                    : "border-[#ADE8F4] bg-[#F7FBFE] text-[#023E8A] hover:border-[#0077B6]"
                                )}
                              >
                                {n}
                              </button>
                            ))}
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="review-comment"
                      className="text-xs font-bold uppercase tracking-wide text-[#023E8A]"
                    >
                      Comentario opcional (máx. 200 caracteres)
                    </label>
                    <textarea
                      id="review-comment"
                      rows={2}
                      maxLength={200}
                      value={reviewComment}
                      onChange={(e) => setReviewComment(e.target.value)}
                      placeholder="Cuéntale a otros ciclistas cómo te fue en el taller."
                      className="w-full rounded-xl border border-[#ADE8F4] bg-white p-3 text-sm"
                    />
                  </div>

                  <Button type="submit" disabled={isPending}>
                    {isPending ? "Enviando evaluación..." : "Enviar evaluación"}
                  </Button>
                </form>
              )}
            </div>
          )}
        </section>

        {/* Right 4 cols: Pickup QR card + Guest claim CTA */}
        <aside className="space-y-5 lg:col-span-4">
          <div className="rounded-3xl border border-[#ADE8F4] bg-[#023E8A] p-6 text-white shadow-[0_14px_40px_rgba(2,62,138,0.2)] space-y-4">
            <div className="flex items-center justify-between">
              <p className="text-xs font-bold uppercase tracking-wider text-[#90E0EF]">
                Código de retiro QR
              </p>
              <QrCode className="h-5 w-5 text-[#48CAE4]" aria-hidden="true" />
            </div>

            <div className="rounded-2xl bg-white p-5 text-center text-[#023E8A] space-y-2.5">
              <Image
                unoptimized
                src={pickupQrDataUrl}
                alt={`Código QR de retiro ${booking.pickup_qr_code}`}
                width={196}
                height={196}
                className="mx-auto h-48 w-48 rounded-xl"
              />
              <p className="font-mono text-base font-extrabold tracking-wider">
                {booking.pickup_qr_code}
              </p>
            </div>

            <a
              href={pickupQrDataUrl}
              download={`qr-${booking.booking_code}.png`}
              className={cn(
                buttonVariants({ variant: "outline", size: "sm" }),
                "w-full border-white/25 bg-white/10 text-white hover:bg-white/20 hover:text-white"
              )}
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              Descargar QR (PNG)
            </a>

            <p className="text-xs leading-relaxed text-[#CAF0F8]">
              Presenta este código en <strong>{booking.workshop_name}</strong> al retirar tu bicicleta para certificar la entrega y recibir el informe de piezas en tu cuenta.
            </p>
          </div>

          {booking.user_id === null && (
            <div className="rounded-3xl border border-[#ADE8F4] bg-white p-6 space-y-3">
              <h2 className="text-base font-bold text-[#023E8A]">
                Guarda esta reserva en tu perfil
              </h2>
              <p className="text-xs leading-relaxed text-[#4A5872]">
                Vincula esta atención a una cuenta icibici para conservar tu historial de mantenciones y el desgaste de tus piezas.
              </p>
              {isSignedIn ? (
                <Button
                  type="button"
                  size="md"
                  disabled={isPending}
                  onClick={handleClaimBooking}
                  className="w-full"
                >
                  <UserPlus className="h-4 w-4" aria-hidden="true" />
                  {isPending ? "Vinculando..." : "Vincular a mi cuenta"}
                </Button>
              ) : (
                <div className="flex flex-col gap-2">
                  <Link
                    href={`/registro?next=${encodeURIComponent(`/mi-reserva/${booking.guest_token}`)}`}
                    className={cn(
                      buttonVariants({ variant: "primary", size: "md" }),
                      "w-full"
                    )}
                  >
                    Crear cuenta gratis
                  </Link>
                  <Link
                    href={`/ingresar?next=${encodeURIComponent(`/mi-reserva/${booking.guest_token}`)}`}
                    className={cn(
                      buttonVariants({ variant: "outline", size: "md" }),
                      "w-full"
                    )}
                  >
                    Ya tengo cuenta
                  </Link>
                </div>
              )}
            </div>
          )}
        </aside>
      </div>

      {/* Reschedule Modal */}
      {rescheduleOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="reschedule-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) closeReschedule();
          }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#023E8A]/55 p-4 backdrop-blur-sm"
        >
          <div
            ref={rescheduleDialogRef}
            className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-3xl border border-[#ADE8F4] bg-white p-6 shadow-2xl space-y-5"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 id="reschedule-title" className="text-xl font-extrabold text-[#023E8A]">
                  Reagendar hora sin costo
                </h2>
                <p className="mt-1 text-xs text-[#4A5872]">
                  Puedes cambiar tu reserva una vez sin costo hasta 24 horas antes.
                </p>
              </div>
              <button
                type="button"
                onClick={closeReschedule}
                aria-label="Cerrar ventana"
                className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-[#ADE8F4] text-[#4A5872] hover:bg-[#CAF0F8]/50 cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="space-y-4">
              <div className="flex flex-wrap gap-2">
                {groupedDates.slice(0, 6).map((group) => (
                  <button
                    key={group.date}
                    type="button"
                    onClick={() => {
                      setNewDate(group.date);
                      setNewTime(group.slots[0]?.slot_time ?? "");
                    }}
                    className={cn(
                      "min-h-[40px] rounded-xl border px-3 py-1.5 text-xs font-semibold cursor-pointer",
                      group.date === newDate
                        ? "border-[#023E8A] bg-[#023E8A] text-white"
                        : "border-[#ADE8F4] bg-[#F7FBFE] text-[#023E8A]"
                    )}
                  >
                    {formatBookingDate(group.date)}
                  </button>
                ))}
              </div>

              {currentDateGroup && (
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {currentDateGroup.slots.map((slot) => (
                    <button
                      key={slot.slot_time}
                      type="button"
                      onClick={() => setNewTime(slot.slot_time)}
                      className={cn(
                        "min-h-[44px] rounded-xl border px-3 py-2 text-xs font-bold cursor-pointer",
                        slot.slot_time === newTime
                          ? "border-[#023E8A] bg-[#CAF0F8] text-[#023E8A] ring-2 ring-[#023E8A]"
                          : "border-[#ADE8F4] bg-white text-[#0B132B]"
                      )}
                    >
                      {formatBookingTime(slot.slot_time)}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="flex justify-end gap-3 border-t border-[#E6EFF6] pt-4">
              <Button type="button" variant="outline" onClick={closeReschedule}>
                Cancelar
              </Button>
              <Button
                type="button"
                disabled={isPending || !newDate || !newTime}
                onClick={handleConfirmReschedule}
              >
                {isPending ? "Guardando..." : "Confirmar nuevo horario"}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Cancel Modal */}
      {cancelOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="cancel-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) closeCancel();
          }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#023E8A]/55 p-4 backdrop-blur-sm"
        >
          <div
            ref={cancelDialogRef}
            className="w-full max-w-md rounded-3xl border border-[#ADE8F4] bg-white p-6 shadow-2xl space-y-5"
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-2.5 text-[#023E8A]">
                <AlertTriangle className="h-5 w-5 text-rose-600" aria-hidden="true" />
                <h2 id="cancel-title" className="text-lg font-extrabold">
                  ¿Cancelar esta reserva?
                </h2>
              </div>
              <button
                type="button"
                onClick={closeCancel}
                aria-label="Cerrar ventana"
                className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-[#ADE8F4] text-[#4A5872] hover:bg-[#CAF0F8]/50 cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <p className="text-sm leading-relaxed text-[#4A5872]">
              {isPendingPayment
                ? "Como el pago aún no se completa, la reserva pendiente se cancelará de inmediato sin cobros y el cupo volverá a quedar libre."
                : freeWindowOpen
                  ? "Como faltan más de 24 horas para tu hora agendada, recibirás devolución del 100% y el cupo volverá a quedar libre."
                  : "Como faltan menos de 24 horas para tu hora agendada, aplica retención del 50% (reembolso del 50%)."}
            </p>

            <div className="flex justify-end gap-3 border-t border-[#E6EFF6] pt-4">
              <Button type="button" variant="outline" onClick={closeCancel}>
                Mantener reserva
              </Button>
              <Button
                type="button"
                disabled={isPending}
                onClick={handleConfirmCancel}
                className="bg-rose-600 text-white hover:bg-rose-700"
              >
                {isPending ? "Cancelando..." : "Confirmar cancelación"}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
