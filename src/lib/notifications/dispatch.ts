import { createAdminClient } from "@/lib/supabase/admin";
import {
  getSiteBaseUrl,
  sendBikeReadyQrEmail,
  sendBookingCancelledEmail,
  sendBookingConfirmedEmail,
  sendBookingReminder24hEmail,
  sendPickupReviewInviteEmail,
  sendWorkshopNewBookingEmail,
  type SendEmailResult,
} from "@/lib/email/resend";
import {
  buildBikeReadyQrWhatsAppText,
  buildBookingCancelledWhatsAppText,
  buildBookingConfirmedWhatsAppText,
  buildBookingReminder24hWhatsAppText,
  buildPickupReviewWhatsAppText,
  isWhatsAppConfigured,
  sendWhatsAppTextMessage,
  type WhatsAppSendResult,
} from "@/lib/notifications/whatsapp";
import type {
  BikeReadyQrEmailInput,
  BookingCancelledEmailInput,
  BookingConfirmedEmailInput,
  BookingReminder24hEmailInput,
  PickupReviewInviteEmailInput,
  WorkshopNewBookingEmailInput,
} from "@/lib/email/templates";

export type NotificationChannel = "email" | "whatsapp" | "both";

function normalizeChannel(channel?: string | null): NotificationChannel {
  if (channel === "whatsapp" || channel === "both") {
    return channel;
  }
  return "email";
}

function shouldSendEmail(channel: NotificationChannel): boolean {
  if (channel === "email" || channel === "both") return true;
  // When WhatsApp is still disabled, fall back to email so cyclists receive critical updates.
  return !isWhatsAppConfigured();
}

function shouldSendWhatsApp(channel: NotificationChannel): boolean {
  return channel === "whatsapp" || channel === "both";
}

async function recordNotificationLog(input: {
  bookingId?: number | null;
  channel: "email" | "whatsapp";
  eventType: string;
  recipient: string;
  status: "sent" | "skipped" | "failed";
  providerMessageId?: string;
  errorMessage?: string;
}) {
  try {
    const admin = createAdminClient();
    if (!admin) return;
    await admin.from("notification_logs").insert({
      booking_id: input.bookingId ?? null,
      channel: input.channel,
      event_type: input.eventType,
      recipient: input.recipient,
      status: input.status,
      provider_message_id: input.providerMessageId ?? null,
      error_message: input.errorMessage ?? null,
    });
  } catch (err) {
    console.warn("[icibici notification] No se pudo registrar log:", err);
  }
}

async function logEmailResult(
  bookingId: number | undefined | null,
  eventType: string,
  recipient: string,
  res: SendEmailResult
) {
  await recordNotificationLog({
    bookingId,
    channel: "email",
    eventType,
    recipient,
    status: res.sent ? "sent" : res.skipped ? "skipped" : "failed",
    providerMessageId: res.id,
    errorMessage: res.error,
  });
}

async function logWhatsAppResult(
  bookingId: number | undefined | null,
  eventType: string,
  recipient: string,
  res: WhatsAppSendResult
) {
  await recordNotificationLog({
    bookingId,
    channel: "whatsapp",
    eventType,
    recipient,
    status: res.sent ? "sent" : res.skipped ? "skipped" : "failed",
    providerMessageId: res.messageId,
    errorMessage: res.error ?? res.reason,
  });
}

export async function notifyBookingConfirmed(input: {
  bookingId?: number | null;
  email: string;
  phone?: string | null;
  preferredChannel?: string | null;
  payload: Omit<BookingConfirmedEmailInput, "manageUrl" | "qrCid"> & {
    guestToken: string;
  };
}) {
  const channel = normalizeChannel(input.preferredChannel);

  if (shouldSendEmail(channel) && input.email) {
    const emailRes = await sendBookingConfirmedEmail(input.email, input.payload);
    await logEmailResult(input.bookingId, "booking_confirmed", input.email, emailRes);
  }

  if (shouldSendWhatsApp(channel) && input.phone) {
    const manageUrl = `${getSiteBaseUrl()}/mi-reserva/${input.payload.guestToken}`;
    const body = buildBookingConfirmedWhatsAppText({
      customerName: input.payload.customerName,
      bookingCode: input.payload.bookingCode,
      workshopName: input.payload.workshopName,
      serviceLabel: input.payload.serviceLabel,
      scheduledDate: input.payload.scheduledDate,
      scheduledTime: input.payload.scheduledTime,
      priceClp: input.payload.priceClp,
      manageUrl,
    });
    const waRes = await sendWhatsAppTextMessage({ toPhone: input.phone, body });
    await logWhatsAppResult(input.bookingId, "booking_confirmed", input.phone, waRes);
  }
}

export async function notifyBookingReminder24h(input: {
  bookingId?: number | null;
  email: string;
  phone?: string | null;
  preferredChannel?: string | null;
  payload: Omit<BookingReminder24hEmailInput, "manageUrl"> & {
    guestToken: string;
  };
}): Promise<{ emailSent: boolean; whatsappSent: boolean }> {
  const channel = normalizeChannel(input.preferredChannel);
  let emailSent = false;
  let whatsappSent = false;

  if (shouldSendEmail(channel) && input.email) {
    const emailRes = await sendBookingReminder24hEmail(input.email, input.payload);
    emailSent = emailRes.sent;
    await logEmailResult(input.bookingId, "booking_reminder_24h", input.email, emailRes);
  }

  if (shouldSendWhatsApp(channel) && input.phone) {
    const manageUrl = `${getSiteBaseUrl()}/mi-reserva/${input.payload.guestToken}`;
    const body = buildBookingReminder24hWhatsAppText({
      ...input.payload,
      manageUrl,
    });
    const waRes = await sendWhatsAppTextMessage({ toPhone: input.phone, body });
    whatsappSent = waRes.sent;
    await logWhatsAppResult(input.bookingId, "booking_reminder_24h", input.phone, waRes);
  }

  return { emailSent, whatsappSent };
}

export async function notifyBikeReadyQr(input: {
  bookingId?: number | null;
  email: string;
  phone?: string | null;
  preferredChannel?: string | null;
  payload: Omit<BikeReadyQrEmailInput, "manageUrl"> & { guestToken: string };
}) {
  const channel = normalizeChannel(input.preferredChannel);

  if (shouldSendEmail(channel) && input.email) {
    const emailRes = await sendBikeReadyQrEmail(input.email, input.payload);
    await logEmailResult(input.bookingId, "bike_ready_qr", input.email, emailRes);
  }

  if (shouldSendWhatsApp(channel) && input.phone) {
    const manageUrl = `${getSiteBaseUrl()}/mi-reserva/${input.payload.guestToken}`;
    const body = buildBikeReadyQrWhatsAppText({
      customerName: input.payload.customerName,
      bookingCode: input.payload.bookingCode,
      workshopName: input.payload.workshopName,
      pickupQrCode: input.payload.pickupQrCode,
      manageUrl,
    });
    const waRes = await sendWhatsAppTextMessage({ toPhone: input.phone, body });
    await logWhatsAppResult(input.bookingId, "bike_ready_qr", input.phone, waRes);
  }
}

export async function notifyPickupReviewInvite(input: {
  bookingId?: number | null;
  email: string;
  phone?: string | null;
  preferredChannel?: string | null;
  payload: Omit<PickupReviewInviteEmailInput, "reviewUrl"> & { guestToken: string };
}) {
  const channel = normalizeChannel(input.preferredChannel);

  if (shouldSendEmail(channel) && input.email) {
    const emailRes = await sendPickupReviewInviteEmail(input.email, input.payload);
    await logEmailResult(input.bookingId, "pickup_review_invite", input.email, emailRes);
  }

  if (shouldSendWhatsApp(channel) && input.phone) {
    const reviewUrl = `${getSiteBaseUrl()}/mi-reserva/${input.payload.guestToken}`;
    const body = buildPickupReviewWhatsAppText({
      customerName: input.payload.customerName,
      bookingCode: input.payload.bookingCode,
      workshopName: input.payload.workshopName,
      reviewUrl,
    });
    const waRes = await sendWhatsAppTextMessage({ toPhone: input.phone, body });
    await logWhatsAppResult(input.bookingId, "pickup_review_invite", input.phone, waRes);
  }
}

export async function notifyBookingCancelled(input: {
  bookingId?: number | null;
  email: string;
  phone?: string | null;
  preferredChannel?: string | null;
  payload: Omit<BookingCancelledEmailInput, "searchUrl">;
}) {
  const channel = normalizeChannel(input.preferredChannel);

  if (shouldSendEmail(channel) && input.email) {
    const emailRes = await sendBookingCancelledEmail(input.email, input.payload);
    await logEmailResult(input.bookingId, "booking_cancelled", input.email, emailRes);
  }

  if (shouldSendWhatsApp(channel) && input.phone) {
    const body = buildBookingCancelledWhatsAppText({
      customerName: input.payload.customerName,
      bookingCode: input.payload.bookingCode,
      workshopName: input.payload.workshopName,
      refundPct: input.payload.refundPct,
    });
    const waRes = await sendWhatsAppTextMessage({ toPhone: input.phone, body });
    await logWhatsAppResult(input.bookingId, "booking_cancelled", input.phone, waRes);
  }
}

async function resolveWorkshopNotificationEmail(
  workshopId: number
): Promise<string | null> {
  try {
    const admin = createAdminClient();
    if (admin) {
      const { data: ws } = await admin
        .from("workshops")
        .select("owner_id")
        .eq("id", workshopId)
        .maybeSingle();

      if (ws?.owner_id) {
        const userRes = await admin.auth.admin.getUserById(ws.owner_id);
        const ownerEmail = userRes.data?.user?.email?.trim();
        if (ownerEmail) {
          return ownerEmail;
        }
      }
    }
  } catch (err) {
    console.warn(
      "[icibici notification] No se pudo resolver correo del dueño del taller:",
      err
    );
  }

  return (
    process.env.WORKSHOP_NOTIFICATION_FALLBACK_EMAIL?.trim() ||
    process.env.RESEND_OVERRIDE_TO?.trim() ||
    null
  );
}

export async function notifyWorkshopNewBooking(input: {
  bookingId?: number | null;
  workshopId: number;
  payload: Omit<WorkshopNewBookingEmailInput, "panelUrl">;
}) {
  const workshopEmail = await resolveWorkshopNotificationEmail(input.workshopId);

  if (!workshopEmail) {
    await recordNotificationLog({
      bookingId: input.bookingId,
      channel: "email",
      eventType: "workshop_new_booking",
      recipient: `workshop:${input.workshopId}`,
      status: "skipped",
      errorMessage: "Sin correo de propietario configurado para el taller.",
    });
    return;
  }

  const emailRes = await sendWorkshopNewBookingEmail(
    workshopEmail,
    input.payload
  );
  await logEmailResult(
    input.bookingId,
    "workshop_new_booking",
    workshopEmail,
    emailRes
  );
}
