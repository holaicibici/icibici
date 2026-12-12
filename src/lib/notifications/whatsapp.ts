import { formatBookingDate, formatBookingTime } from "@/lib/bookings";
import { formatClp } from "@/lib/catalog";

export interface WhatsAppSendResult {
  sent: boolean;
  skipped?: boolean;
  reason?: string;
  messageId?: string;
  error?: string;
}

const META_GRAPH_VERSION = "v21.0";

export function isWhatsAppConfigured(): boolean {
  return (
    process.env.WHATSAPP_ENABLED?.trim().toLowerCase() === "true" &&
    Boolean(process.env.WHATSAPP_ACCESS_TOKEN?.trim()) &&
    Boolean(process.env.WHATSAPP_PHONE_NUMBER_ID?.trim())
  );
}

/**
 * Normalizes Chilean phone numbers into E.164 digits without '+' (e.g. "56912345678").
 */
export function normalizeChileanPhoneForWhatsApp(rawPhone: string): string | null {
  const digits = rawPhone.replace(/\D/g, "");
  if (!digits) return null;

  if (digits.startsWith("569") && digits.length === 11) {
    return digits;
  }
  if (digits.startsWith("9") && digits.length === 9) {
    return `56${digits}`;
  }
  if (digits.startsWith("56") && digits.length >= 10 && digits.length <= 12) {
    return digits;
  }
  if (digits.length >= 10 && digits.length <= 15) {
    return digits;
  }
  return null;
}

export async function sendWhatsAppTextMessage(input: {
  toPhone: string;
  body: string;
}): Promise<WhatsAppSendResult> {
  if (!isWhatsAppConfigured()) {
    return {
      sent: false,
      skipped: true,
      reason: "whatsapp_disabled",
    };
  }

  const normalizedPhone = normalizeChileanPhoneForWhatsApp(input.toPhone);
  if (!normalizedPhone) {
    return {
      sent: false,
      skipped: true,
      reason: "invalid_phone",
    };
  }

  const accessToken = process.env.WHATSAPP_ACCESS_TOKEN!.trim();
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID!.trim();
  const url = `https://graph.facebook.com/${META_GRAPH_VERSION}/${encodeURIComponent(phoneNumberId)}/messages`;

  try {
    const response = await fetch(url, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        messaging_product: "whatsapp",
        recipient_type: "individual",
        to: normalizedPhone,
        type: "text",
        text: {
          preview_url: false,
          body: input.body,
        },
      }),
    });

    const json = (await response.json().catch(() => ({}))) as {
      messages?: { id?: string }[];
      error?: { message?: string };
    };

    if (!response.ok) {
      return {
        sent: false,
        error: json.error?.message || `HTTP ${response.status} al enviar WhatsApp.`,
      };
    }

    return {
      sent: true,
      messageId: json.messages?.[0]?.id,
    };
  } catch (err) {
    return {
      sent: false,
      error:
        err instanceof Error
          ? err.message
          : "Error inesperado enviando WhatsApp.",
    };
  }
}

export function buildBookingConfirmedWhatsAppText(input: {
  customerName: string;
  bookingCode: string;
  workshopName: string;
  serviceLabel: string;
  scheduledDate: string;
  scheduledTime: string;
  priceClp: number;
  manageUrl: string;
}): string {
  const firstName = input.customerName.trim().split(/\s+/)[0] || "ciclista";
  return [
    `Hola ${firstName}, tu hora en ${input.workshopName} quedó confirmada (${input.bookingCode}).`,
    `Servicio: ${input.serviceLabel} (${formatClp(input.priceClp)})`,
    `Fecha: ${formatBookingDate(input.scheduledDate)} · ${formatBookingTime(input.scheduledTime)} hrs`,
    `Gestiona tu reserva aquí: ${input.manageUrl}`,
  ].join("\n");
}

export function buildBookingReminder24hWhatsAppText(input: {
  customerName: string;
  bookingCode: string;
  workshopName: string;
  workshopAddress: string;
  serviceLabel: string;
  scheduledDate: string;
  scheduledTime: string;
  manageUrl: string;
}): string {
  const firstName = input.customerName.trim().split(/\s+/)[0] || "ciclista";
  return [
    `Recordatorio icibici: Hola ${firstName}, mañana es tu cita en ${input.workshopName} (${input.bookingCode}).`,
    `Servicio: ${input.serviceLabel}`,
    `Hora: ${formatBookingDate(input.scheduledDate)} · ${formatBookingTime(input.scheduledTime)} hrs`,
    `Dirección: ${input.workshopAddress}`,
    `Detalle: ${input.manageUrl}`,
  ].join("\n");
}

export function buildBikeReadyQrWhatsAppText(input: {
  customerName: string;
  bookingCode: string;
  workshopName: string;
  pickupQrCode: string;
  manageUrl: string;
}): string {
  const firstName = input.customerName.trim().split(/\s+/)[0] || "ciclista";
  return [
    `¡Hola ${firstName}! Tu bicicleta ya está lista en ${input.workshopName} (${input.bookingCode}).`,
    `Código de retiro QR: ${input.pickupQrCode}`,
    `Revisa el informe y muestra tu QR aquí: ${input.manageUrl}`,
  ].join("\n");
}

export function buildPickupReviewWhatsAppText(input: {
  customerName: string;
  bookingCode: string;
  workshopName: string;
  reviewUrl: string;
}): string {
  const firstName = input.customerName.trim().split(/\s+/)[0] || "ciclista";
  return [
    `Hola ${firstName}, confirmamos el retiro de tu bicicleta desde ${input.workshopName} (${input.bookingCode}).`,
    `Cuéntanos cómo fue tu experiencia en 1 minuto: ${input.reviewUrl}`,
  ].join("\n");
}

export function buildBookingCancelledWhatsAppText(input: {
  customerName: string;
  bookingCode: string;
  workshopName: string;
  refundPct: number;
}): string {
  const firstName = input.customerName.trim().split(/\s+/)[0] || "ciclista";
  return `Hola ${firstName}, tu reserva ${input.bookingCode} en ${input.workshopName} fue cancelada (reembolso ${input.refundPct}%).`;
}
