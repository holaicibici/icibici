import { Resend, type Attachment } from "resend";
import {
  buildAdminNewWorkshopApplicationEmail,
  buildBikeReadyQrEmail,
  buildBikeTransferAcceptedEmail,
  buildBikeTransferReceivedEmail,
  buildBikeTransferRejectedEmail,
  buildBookingCancelledEmail,
  buildBookingConfirmedEmail,
  buildBookingReminder24hEmail,
  buildPickupReviewInviteEmail,
  buildWorkshopDecisionEmail,
  buildWorkshopNewBookingEmail,
  injectTestOverrideBanner,
  type AdminNewWorkshopApplicationEmailInput,
  type BikeReadyQrEmailInput,
  type BikeTransferDecisionEmailInput,
  type BikeTransferReceivedEmailInput,
  type BookingCancelledEmailInput,
  type BookingConfirmedEmailInput,
  type BookingReminder24hEmailInput,
  type PickupReviewInviteEmailInput,
  type WorkshopDecisionEmailInput,
  type WorkshopNewBookingEmailInput,
} from "@/lib/email/templates";
import { generatePickupQrPngBuffer, PICKUP_QR_CID } from "@/lib/qr";

export interface SendEmailResult {
  sent: boolean;
  skipped?: boolean;
  id?: string;
  deliveredTo?: string;
  error?: string;
}

export function getSiteBaseUrl(): string {
  const raw =
    process.env.NEXT_PUBLIC_SITE_URL?.trim() || "http://localhost:3000";
  return raw.replace(/\/+$/, "");
}

export async function sendTransactionalEmail(input: {
  to: string;
  subject: string;
  html: string;
  text: string;
  attachments?: Attachment[];
}): Promise<SendEmailResult> {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  if (!apiKey) {
    console.warn("[icibici email] RESEND_API_KEY no configurada; envío omitido.");
    return { sent: false, skipped: true };
  }

  const from =
    process.env.RESEND_FROM_EMAIL?.trim() || "icibici <onboarding@resend.dev>";
  const overrideTo = process.env.RESEND_OVERRIDE_TO?.trim();
  const isOverridden = Boolean(overrideTo && overrideTo.toLowerCase() !== input.to.trim().toLowerCase());
  const finalTo = overrideTo || input.to.trim();
  const finalSubject = overrideTo ? `[PRUEBA] ${input.subject}` : input.subject;
  const finalHtml = isOverridden
    ? injectTestOverrideBanner(input.html, input.to.trim())
    : input.html;
  const finalText = isOverridden
    ? `[MODO PRUEBA - Destinatario original: ${input.to.trim()}]\n\n${input.text}`
    : input.text;

  try {
    const resend = new Resend(apiKey);
    const { data, error } = await resend.emails.send({
      from,
      to: [finalTo],
      subject: finalSubject,
      html: finalHtml,
      text: finalText,
      ...(input.attachments?.length ? { attachments: input.attachments } : {}),
    });

    if (error) {
      console.error("[icibici email] Error Resend:", error);
      return { sent: false, error: error.message || "Error enviando correo." };
    }

    return {
      sent: true,
      id: data?.id,
      deliveredTo: finalTo,
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : "Error inesperado en Resend.";
    console.error("[icibici email] Excepción al enviar correo:", message);
    return { sent: false, error: message };
  }
}

async function buildInlineQrAttachment(
  pickupQrCode: string,
  bookingCode: string
): Promise<Attachment[]> {
  try {
    const pngBuffer = await generatePickupQrPngBuffer(pickupQrCode);
    return [
      {
        filename: `qr-${bookingCode}.png`,
        content: pngBuffer,
        contentType: "image/png",
        contentId: PICKUP_QR_CID,
      },
    ];
  } catch (err) {
    console.warn("[icibici email] No se pudo generar PNG del QR para adjuntar:", err);
    return [];
  }
}

export async function sendBookingConfirmedEmail(
  to: string,
  data: Omit<BookingConfirmedEmailInput, "manageUrl" | "qrCid"> & {
    guestToken: string;
  }
): Promise<SendEmailResult> {
  const manageUrl = `${getSiteBaseUrl()}/mi-reserva/${data.guestToken}`;
  const attachments = await buildInlineQrAttachment(
    data.pickupQrCode,
    data.bookingCode
  );
  const msg = buildBookingConfirmedEmail({
    ...data,
    manageUrl,
    qrCid: attachments.length > 0 ? PICKUP_QR_CID : null,
  });
  return sendTransactionalEmail({ to, ...msg, attachments });
}

export async function sendBikeReadyQrEmail(
  to: string,
  data: Omit<BikeReadyQrEmailInput, "manageUrl" | "qrCid"> & {
    guestToken: string;
  }
): Promise<SendEmailResult> {
  const manageUrl = `${getSiteBaseUrl()}/mi-reserva/${data.guestToken}`;
  const attachments = await buildInlineQrAttachment(
    data.pickupQrCode,
    data.bookingCode
  );
  const msg = buildBikeReadyQrEmail({
    ...data,
    manageUrl,
    qrCid: attachments.length > 0 ? PICKUP_QR_CID : null,
  });
  return sendTransactionalEmail({ to, ...msg, attachments });
}

export async function sendPickupReviewInviteEmail(
  to: string,
  data: Omit<PickupReviewInviteEmailInput, "reviewUrl"> & { guestToken: string }
): Promise<SendEmailResult> {
  const reviewUrl = `${getSiteBaseUrl()}/mi-reserva/${data.guestToken}`;
  const msg = buildPickupReviewInviteEmail({ ...data, reviewUrl });
  return sendTransactionalEmail({ to, ...msg });
}

export async function sendBookingCancelledEmail(
  to: string,
  data: Omit<BookingCancelledEmailInput, "searchUrl">
): Promise<SendEmailResult> {
  const searchUrl = `${getSiteBaseUrl()}/buscar`;
  const msg = buildBookingCancelledEmail({ ...data, searchUrl });
  return sendTransactionalEmail({ to, ...msg });
}

export async function sendWorkshopDecisionEmail(
  to: string,
  data: Omit<WorkshopDecisionEmailInput, "panelUrl">
): Promise<SendEmailResult> {
  const panelUrl = `${getSiteBaseUrl()}/talleres`;
  const msg = buildWorkshopDecisionEmail({ ...data, panelUrl });
  return sendTransactionalEmail({ to, ...msg });
}

export async function sendBookingReminder24hEmail(
  to: string,
  data: Omit<BookingReminder24hEmailInput, "manageUrl"> & { guestToken: string }
): Promise<SendEmailResult> {
  const manageUrl = `${getSiteBaseUrl()}/mi-reserva/${data.guestToken}`;
  const msg = buildBookingReminder24hEmail({ ...data, manageUrl });
  return sendTransactionalEmail({ to, ...msg });
}

export async function sendWorkshopNewBookingEmail(
  to: string,
  data: Omit<WorkshopNewBookingEmailInput, "panelUrl">
): Promise<SendEmailResult> {
  const panelUrl = `${getSiteBaseUrl()}/talleres`;
  const msg = buildWorkshopNewBookingEmail({ ...data, panelUrl });
  return sendTransactionalEmail({ to, ...msg });
}

export async function sendBikeTransferReceivedEmail(
  to: string,
  data: Omit<BikeTransferReceivedEmailInput, "accountUrl">
): Promise<SendEmailResult> {
  const accountUrl = `${getSiteBaseUrl()}/mi-cuenta?tab=bicicletas`;
  const msg = buildBikeTransferReceivedEmail({ ...data, accountUrl });
  return sendTransactionalEmail({ to, ...msg });
}

export async function sendBikeTransferAcceptedEmail(
  to: string,
  data: Omit<BikeTransferDecisionEmailInput, "accountUrl">
): Promise<SendEmailResult> {
  const accountUrl = `${getSiteBaseUrl()}/mi-cuenta?tab=bicicletas`;
  const msg = buildBikeTransferAcceptedEmail({ ...data, accountUrl });
  return sendTransactionalEmail({ to, ...msg });
}

export async function sendBikeTransferRejectedEmail(
  to: string,
  data: Omit<BikeTransferDecisionEmailInput, "accountUrl">
): Promise<SendEmailResult> {
  const accountUrl = `${getSiteBaseUrl()}/mi-cuenta?tab=bicicletas`;
  const msg = buildBikeTransferRejectedEmail({ ...data, accountUrl });
  return sendTransactionalEmail({ to, ...msg });
}

export async function sendAdminNewWorkshopApplicationEmail(
  to: string,
  data: Omit<AdminNewWorkshopApplicationEmailInput, "adminUrl">
): Promise<SendEmailResult> {
  const adminUrl = `${getSiteBaseUrl()}/admin?tab=talleres`;
  const msg = buildAdminNewWorkshopApplicationEmail({ ...data, adminUrl });
  return sendTransactionalEmail({ to, ...msg });
}
