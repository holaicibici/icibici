export type BookingStatus =
  | "pending_payment"
  | "confirmed"
  | "received"
  | "ready_for_pickup"
  | "completed"
  | "cancelled_by_customer"
  | "cancelled_by_workshop"
  | "no_show"
  | "expired";

export const BOOKING_STATUS_META: Record<
  BookingStatus,
  {
    label: string;
    variant: "ice" | "navy" | "success" | "warning" | "danger" | "outline";
    description: string;
  }
> = {
  pending_payment: {
    label: "Pago pendiente",
    variant: "warning",
    description:
      "Tu cupo está reservado temporalmente. Completa el pago en Mercado Pago para confirmar tu hora.",
  },
  confirmed: {
    label: "Confirmada",
    variant: "ice",
    description: "Tu hora está reservada. Presenta tu bicicleta en el horario elegido.",
  },
  received: {
    label: "En taller",
    variant: "navy",
    description: "El taller recibió tu bicicleta y está realizando el servicio.",
  },
  ready_for_pickup: {
    label: "Lista para retirar",
    variant: "warning",
    description: "Tu bicicleta está lista. Muestra tu código QR al retirarla.",
  },
  completed: {
    label: "Entregada",
    variant: "success",
    description: "Retiro validado con QR. Ya puedes consultar el informe y evaluar al taller.",
  },
  cancelled_by_customer: {
    label: "Cancelada",
    variant: "outline",
    description: "Reserva cancelada por el ciclista.",
  },
  cancelled_by_workshop: {
    label: "Cancelada por el taller",
    variant: "danger",
    description: "El taller canceló esta cita (reembolso 100%).",
  },
  no_show: {
    label: "No se presentó",
    variant: "danger",
    description: "La bicicleta no fue entregada en la fecha acordada.",
  },
  expired: {
    label: "Pago expirado",
    variant: "outline",
    description: "El plazo de pago venció antes de completarse y el cupo fue liberado.",
  },
};

export const ACTIVE_BOOKING_STATUSES: ReadonlySet<string> = new Set([
  "confirmed",
  "received",
  "ready_for_pickup",
]);

const CHILE_WEEKDAYS = [
  "Domingo",
  "Lunes",
  "Martes",
  "Miércoles",
  "Jueves",
  "Viernes",
  "Sábado",
];

const CHILE_MONTHS = [
  "ene",
  "feb",
  "mar",
  "abr",
  "may",
  "jun",
  "jul",
  "ago",
  "sep",
  "oct",
  "nov",
  "dic",
];

/**
 * Formats a YYYY-MM-DD date string without UTC-to-local shift.
 */
export function formatBookingDate(dateStr: string): string {
  const parts = dateStr.split("-").map(Number);
  if (parts.length !== 3 || parts.some((n) => Number.isNaN(n))) {
    return dateStr;
  }
  const [year, month, day] = parts;
  const dt = new Date(Date.UTC(year, month - 1, day));
  const weekday = CHILE_WEEKDAYS[dt.getUTCDay()];
  const monthLabel = CHILE_MONTHS[dt.getUTCMonth()];
  return `${weekday} ${day} ${monthLabel}`;
}

export function formatBookingTime(timeStr: string): string {
  return timeStr.slice(0, 5);
}

/**
 * Client-side UI hint for the >= 24h free reschedule / 100% refund rule.
 * Server RPC remains authoritative.
 */
export function canModifyFree(scheduledAtIso: string): boolean {
  const scheduledMs = new Date(scheduledAtIso).getTime();
  if (Number.isNaN(scheduledMs)) return false;
  return scheduledMs - Date.now() >= 24 * 60 * 60 * 1000;
}
