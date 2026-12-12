import { formatClp } from "@/lib/catalog";
import { formatBookingDate, formatBookingTime } from "@/lib/bookings";

export interface EmailMessageContent {
  subject: string;
  html: string;
  text: string;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function renderEmailShell(input: {
  preheader: string;
  badgeText: string;
  title: string;
  bodyHtml: string;
  ctaLabel?: string;
  ctaUrl?: string;
  footerNote?: string;
}): string {
  const ctaBlock =
    input.ctaLabel && input.ctaUrl
      ? `
      <div style="margin:28px 0 8px;text-align:center;">
        <a href="${escapeHtml(input.ctaUrl)}" style="display:inline-block;background-color:#0077B6;color:#FFFFFF;font-weight:700;font-size:15px;line-height:1;text-decoration:none;padding:15px 28px;border-radius:999px;">
          ${escapeHtml(input.ctaLabel)}
        </a>
      </div>`
      : "";

  return `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(input.title)}</title>
</head>
<body style="margin:0;padding:0;background-color:#F7FBFE;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#0B132B;">
  <span style="display:none;max-height:0;overflow:hidden;opacity:0;">${escapeHtml(input.preheader)}</span>
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#F7FBFE;padding:32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:600px;background-color:#FFFFFF;border:1px solid #ADE8F4;border-radius:24px;overflow:hidden;">
          <tr>
            <td style="background-color:#023E8A;padding:26px 32px;">
              <div style="font-size:24px;font-weight:800;letter-spacing:-0.02em;color:#FFFFFF;">icibici</div>
              <div style="margin-top:8px;display:inline-block;background-color:rgba(144,224,239,0.18);color:#CAF0F8;font-size:11px;font-weight:700;letter-spacing:0.06em;text-transform:uppercase;padding:5px 12px;border-radius:999px;">
                ${escapeHtml(input.badgeText)}
              </div>
              <h1 style="margin:14px 0 0;font-size:22px;line-height:1.3;font-weight:800;color:#FFFFFF;">
                ${escapeHtml(input.title)}
              </h1>
            </td>
          </tr>
          <tr>
            <td style="padding:28px 32px 32px;font-size:15px;line-height:1.6;color:#0B132B;">
              ${input.bodyHtml}
              ${ctaBlock}
            </td>
          </tr>
          <tr>
            <td style="background-color:#F7FBFE;border-top:1px solid #E6EFF6;padding:20px 32px;font-size:12px;line-height:1.5;color:#4A5872;">
              ${input.footerNote ? `<p style="margin:0 0 8px;">${escapeHtml(input.footerNote)}</p>` : ""}
              <p style="margin:0;">icibici · Mantención y reparación de bicicletas con precio fijo IVA incluido y retiro validado con QR.</p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

export function injectTestOverrideBanner(
  html: string,
  originalRecipient: string
): string {
  const banner = `<div style="background-color:#FEF3C7;border-bottom:1px solid #F59E0B;color:#92400E;padding:12px 20px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:13px;font-weight:600;text-align:center;">Modo prueba Resend · Destinatario original: ${escapeHtml(originalRecipient)}</div>`;
  return html.replace(/<body([^>]*)>/i, `<body$1>${banner}`);
}

export interface BookingConfirmedEmailInput {
  customerName: string;
  bookingCode: string;
  workshopName: string;
  workshopAddress: string;
  serviceLabel: string;
  scheduledDate: string;
  scheduledTime: string;
  priceClp: number;
  discountClp?: number;
  couponCode?: string | null;
  pickupQrCode: string;
  manageUrl: string;
}

export function buildBookingConfirmedEmail(
  input: BookingConfirmedEmailInput
): EmailMessageContent {
  const firstName = input.customerName.trim().split(/\s+/)[0] || "ciclista";
  const dateLabel = formatBookingDate(input.scheduledDate);
  const timeLabel = formatBookingTime(input.scheduledTime);
  const discountLine =
    input.discountClp && input.discountClp > 0
      ? `<tr><td style="padding:6px 0;color:#4A5872;">Cupón aplicado (${escapeHtml(input.couponCode ?? "DESCUENTO")})</td><td align="right" style="padding:6px 0;font-weight:700;color:#047857;">-${escapeHtml(formatClp(input.discountClp))}</td></tr>`
      : "";

  const bodyHtml = `
    <p style="margin:0 0 16px;">Hola <strong>${escapeHtml(firstName)}</strong>, tu hora en <strong>${escapeHtml(input.workshopName)}</strong> quedó confirmada.</p>
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#F7FBFE;border:1px solid #ADE8F4;border-radius:16px;padding:18px 20px;font-size:14px;">
      <tr><td style="padding:6px 0;color:#4A5872;">Código de reserva</td><td align="right" style="padding:6px 0;font-weight:800;color:#023E8A;font-family:monospace;">${escapeHtml(input.bookingCode)}</td></tr>
      <tr><td style="padding:6px 0;color:#4A5872;">Servicio</td><td align="right" style="padding:6px 0;font-weight:700;color:#0B132B;">${escapeHtml(input.serviceLabel)}</td></tr>
      <tr><td style="padding:6px 0;color:#4A5872;">Recepción en taller</td><td align="right" style="padding:6px 0;font-weight:700;color:#0B132B;">${escapeHtml(dateLabel)} · ${escapeHtml(timeLabel)}</td></tr>
      <tr><td style="padding:6px 0;color:#4A5872;">Dirección</td><td align="right" style="padding:6px 0;color:#0B132B;">${escapeHtml(input.workshopAddress)}</td></tr>
      ${discountLine}
      <tr><td style="padding:10px 0 4px;border-top:1px solid #ADE8F4;font-weight:700;color:#023E8A;">Total fijo (IVA incl.)</td><td align="right" style="padding:10px 0 4px;border-top:1px solid #ADE8F4;font-size:18px;font-weight:800;color:#023E8A;">${escapeHtml(formatClp(input.priceClp))}</td></tr>
    </table>
    <div style="margin-top:18px;padding:16px 18px;background-color:#CAF0F8;border-radius:14px;font-size:13px;color:#023E8A;">
      <strong>Código QR de retiro:</strong> <span style="font-family:monospace;font-weight:800;">${escapeHtml(input.pickupQrCode)}</span><br/>
      Guarda este correo. Desde el botón de abajo puedes reagendar una vez sin costo o cancelar con reembolso 100% hasta 24 h antes.
    </div>
  `;

  return {
    subject: `Reserva confirmada ${input.bookingCode} · ${input.workshopName}`,
    html: renderEmailShell({
      preheader: `Tu hora en ${input.workshopName} para el ${dateLabel} a las ${timeLabel} está confirmada.`,
      badgeText: "Reserva confirmada",
      title: "¡Tu hora en el taller está lista!",
      bodyHtml,
      ctaLabel: "Gestionar mi reserva y ver QR",
      ctaUrl: input.manageUrl,
      footerNote: "Este enlace es personal y te permite gestionar tu reserva incluso sin iniciar sesión.",
    }),
    text: `Hola ${firstName}, tu reserva ${input.bookingCode} en ${input.workshopName} (${input.workshopAddress}) quedó confirmada.\nServicio: ${input.serviceLabel}\nRecepción: ${dateLabel} ${timeLabel}\nTotal: ${formatClp(input.priceClp)}\nCódigo QR de retiro: ${input.pickupQrCode}\nGestiona tu reserva aquí: ${input.manageUrl}`,
  };
}

export interface BikeReadyQrEmailInput {
  customerName: string;
  bookingCode: string;
  workshopName: string;
  workshopAddress: string;
  serviceLabel: string;
  pickupQrCode: string;
  mechanicNotes?: string | null;
  items: {
    component_label: string;
    status: "bien" | "revisar_pronto" | "cambiar_ahora";
    note?: string;
  }[];
  manageUrl: string;
}

const STATUS_BADGE: Record<
  "bien" | "revisar_pronto" | "cambiar_ahora",
  { label: string; bg: string; color: string }
> = {
  bien: { label: "Bien", bg: "#DCFCE7", color: "#166534" },
  revisar_pronto: { label: "Revisar pronto", bg: "#FEF3C7", color: "#92400E" },
  cambiar_ahora: { label: "Cambiar ahora", bg: "#FFE4E6", color: "#9F1239" },
};

export function buildBikeReadyQrEmail(
  input: BikeReadyQrEmailInput
): EmailMessageContent {
  const firstName = input.customerName.trim().split(/\s+/)[0] || "ciclista";
  const rowsHtml = input.items
    .map((item) => {
      const badge = STATUS_BADGE[item.status] ?? STATUS_BADGE.bien;
      return `<tr>
        <td style="padding:8px 0;border-bottom:1px solid #E6EFF6;font-size:13px;color:#0B132B;">
          <strong>${escapeHtml(item.component_label)}</strong>
          ${item.note ? `<div style="font-size:12px;color:#4A5872;">${escapeHtml(item.note)}</div>` : ""}
        </td>
        <td align="right" style="padding:8px 0;border-bottom:1px solid #E6EFF6;">
          <span style="display:inline-block;background-color:${badge.bg};color:${badge.color};font-size:11px;font-weight:700;padding:4px 10px;border-radius:999px;">
            ${badge.label}
          </span>
        </td>
      </tr>`;
    })
    .join("");

  const bodyHtml = `
    <p style="margin:0 0 16px;">Hola <strong>${escapeHtml(firstName)}</strong>, <strong>${escapeHtml(input.workshopName)}</strong> terminó tu servicio de <strong>${escapeHtml(input.serviceLabel)}</strong>. Ya puedes pasar a retirar tu bicicleta.</p>
    <div style="margin:18px 0;padding:20px;background-color:#023E8A;border-radius:18px;text-align:center;color:#FFFFFF;">
      <div style="font-size:11px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:#90E0EF;">Presenta este código al retirar</div>
      <div style="margin-top:8px;font-family:monospace;font-size:24px;font-weight:800;letter-spacing:0.06em;color:#FFFFFF;">${escapeHtml(input.pickupQrCode)}</div>
      <div style="margin-top:8px;font-size:12px;color:#CAF0F8;">Dirección: ${escapeHtml(input.workshopAddress)}</div>
    </div>
    ${
      input.mechanicNotes
        ? `<div style="margin:16px 0;padding:14px 16px;background-color:#F7FBFE;border-left:4px solid #0077B6;border-radius:8px;font-size:13px;color:#0B132B;"><strong>Notas del mecánico:</strong> ${escapeHtml(input.mechanicNotes)}</div>`
        : ""
    }
    ${
      rowsHtml
        ? `<div style="margin-top:18px;">
            <p style="margin:0 0 8px;font-size:13px;font-weight:700;color:#023E8A;text-transform:uppercase;letter-spacing:0.04em;">Informe técnico de componentes</p>
            <table role="presentation" width="100%" cellspacing="0" cellpadding="0">${rowsHtml}</table>
          </div>`
        : ""
    }
  `;

  return {
    subject: `¡Tu bicicleta está lista para retirar! · Código ${input.pickupQrCode}`,
    html: renderEmailShell({
      preheader: `${input.workshopName} finalizó tu servicio. Presenta el código ${input.pickupQrCode} al retirar.`,
      badgeText: "Lista para retirar",
      title: "Tu bicicleta ya está lista",
      bodyHtml,
      ctaLabel: "Abrir QR e informe completo",
      ctaUrl: input.manageUrl,
    }),
    text: `Hola ${firstName}, ${input.workshopName} terminó tu ${input.serviceLabel}.\nCódigo QR de retiro: ${input.pickupQrCode}\nDirección: ${input.workshopAddress}\n${input.mechanicNotes ? `Notas del mecánico: ${input.mechanicNotes}\n` : ""}Revisa tu informe completo aquí: ${input.manageUrl}`,
  };
}

export interface PickupReviewInviteEmailInput {
  customerName: string;
  bookingCode: string;
  workshopName: string;
  serviceLabel: string;
  reviewUrl: string;
}

export function buildPickupReviewInviteEmail(
  input: PickupReviewInviteEmailInput
): EmailMessageContent {
  const firstName = input.customerName.trim().split(/\s+/)[0] || "ciclista";

  const bodyHtml = `
    <p style="margin:0 0 14px;">Hola <strong>${escapeHtml(firstName)}</strong>, confirmamos el retiro seguro de tu bicicleta desde <strong>${escapeHtml(input.workshopName)}</strong> (reserva <strong>${escapeHtml(input.bookingCode)}</strong>).</p>
    <p style="margin:0 0 14px;">El estado actualizado de tus componentes ya se sincronizó en tu ficha técnica de icibici.</p>
    <div style="margin:18px 0;padding:16px 18px;background-color:#F7FBFE;border:1px solid #ADE8F4;border-radius:16px;font-size:14px;color:#023E8A;">
      <strong>¿Cómo fue tu experiencia?</strong><br/>
      Evalúa al taller en 5 dimensiones (puntualidad, respuesta, trabajo, amabilidad y confianza). Solo toma 1 minuto y ayuda a toda la comunidad ciclista.
    </div>
  `;

  return {
    subject: `Retiro confirmado · Evalúa a ${input.workshopName}`,
    html: renderEmailShell({
      preheader: `Confirmamos el retiro de tu bici en ${input.workshopName}. Cuéntanos cómo te fue.`,
      badgeText: "Entrega validada con QR",
      title: "¡A rodar! Evalúa tu atención",
      bodyHtml,
      ctaLabel: "Evaluar al taller",
      ctaUrl: input.reviewUrl,
    }),
    text: `Hola ${firstName}, confirmamos el retiro de tu bicicleta desde ${input.workshopName} (${input.bookingCode}).\nEvalúa tu atención aquí: ${input.reviewUrl}`,
  };
}

export interface BookingCancelledEmailInput {
  customerName: string;
  bookingCode: string;
  workshopName: string;
  serviceLabel: string;
  refundPct: number;
  cancelledBy: "ciclista" | "taller" | "admin";
  reason?: string | null;
  searchUrl: string;
}

export function buildBookingCancelledEmail(
  input: BookingCancelledEmailInput
): EmailMessageContent {
  const firstName = input.customerName.trim().split(/\s+/)[0] || "ciclista";
  const actorLabel =
    input.cancelledBy === "taller"
      ? `por ${input.workshopName}`
      : input.cancelledBy === "admin"
        ? "por el equipo de icibici"
        : "a solicitud tuya";

  const bodyHtml = `
    <p style="margin:0 0 14px;">Hola <strong>${escapeHtml(firstName)}</strong>, tu reserva <strong>${escapeHtml(input.bookingCode)}</strong> (${escapeHtml(input.serviceLabel)} en ${escapeHtml(input.workshopName)}) fue cancelada ${escapeHtml(actorLabel)}.</p>
    <div style="margin:16px 0;padding:16px 18px;background-color:#F7FBFE;border:1px solid #ADE8F4;border-radius:16px;font-size:14px;">
      <strong>Reembolso aplicado:</strong> ${input.refundPct}% del monto pagado.
      ${input.reason ? `<div style="margin-top:8px;color:#4A5872;">Motivo: ${escapeHtml(input.reason)}</div>` : ""}
    </div>
    <p style="margin:0;font-size:14px;color:#4A5872;">Si necesitas agendar en otro horario o taller de tu comuna, puedes buscar disponibilidad al instante.</p>
  `;

  return {
    subject: `Reserva ${input.bookingCode} cancelada · Reembolso ${input.refundPct}%`,
    html: renderEmailShell({
      preheader: `Tu reserva ${input.bookingCode} fue cancelada con reembolso del ${input.refundPct}%.`,
      badgeText: "Reserva cancelada",
      title: "Confirmación de cancelación",
      bodyHtml,
      ctaLabel: "Buscar otro taller disponible",
      ctaUrl: input.searchUrl,
    }),
    text: `Hola ${firstName}, tu reserva ${input.bookingCode} (${input.serviceLabel} en ${input.workshopName}) fue cancelada ${actorLabel}.\nReembolso aplicado: ${input.refundPct}%.\n${input.reason ? `Motivo: ${input.reason}\n` : ""}Buscar otros talleres: ${input.searchUrl}`,
  };
}

export interface WorkshopDecisionEmailInput {
  workshopName: string;
  decision: "approved" | "rejected" | "suspended";
  reason?: string | null;
  panelUrl: string;
}

export function buildWorkshopDecisionEmail(
  input: WorkshopDecisionEmailInput
): EmailMessageContent {
  const isApproved = input.decision === "approved";
  const badgeText = isApproved
    ? "Taller aprobado"
    : input.decision === "rejected"
      ? "Postulación revisada"
      : "Taller suspendido";
  const title = isApproved
    ? `¡${input.workshopName} ya está publicado en icibici!`
    : input.decision === "rejected"
      ? `Actualización sobre la postulación de ${input.workshopName}`
      : `${input.workshopName} fue suspendido temporalmente`;

  const bodyHtml = isApproved
    ? `
      <p style="margin:0 0 14px;">¡Buenas noticias! Tu taller <strong>${escapeHtml(input.workshopName)}</strong> fue aprobado por el equipo de icibici y ya aparece visible en el buscador para ciclistas de tu comuna.</p>
      <p style="margin:0;font-size:14px;color:#4A5872;">Desde tu panel operativo puedes ajustar tus horarios, cupos diarios, servicios y gestionar las reservas con cierre técnico y retiro por QR.</p>
    `
    : `
      <p style="margin:0 0 14px;">Te informamos que el estado de <strong>${escapeHtml(input.workshopName)}</strong> en icibici cambió a <strong>${input.decision === "rejected" ? "Rechazado" : "Suspendido"}</strong>.</p>
      ${
        input.reason
          ? `<div style="margin:14px 0;padding:14px 16px;background-color:#FFF1F2;border:1px solid #FECDD3;border-radius:14px;font-size:13px;color:#9F1239;"><strong>Motivo indicado:</strong> ${escapeHtml(input.reason)}</div>`
          : ""
      }
      <p style="margin:0;font-size:14px;color:#4A5872;">Si deseas revisar observaciones o reactivar tu taller, contáctanos respondiendo a este correo.</p>
    `;

  return {
    subject: isApproved
      ? `¡Taller aprobado! ${input.workshopName} ya está en icibici`
      : `Estado de tu taller ${input.workshopName} en icibici`,
    html: renderEmailShell({
      preheader: title,
      badgeText,
      title,
      bodyHtml,
      ctaLabel: isApproved ? "Ir a mi panel de taller" : "Ver estado en mi panel",
      ctaUrl: input.panelUrl,
    }),
    text: `${title}\n${input.reason ? `Motivo: ${input.reason}\n` : ""}Ingresa a tu panel aquí: ${input.panelUrl}`,
  };
}

export interface BookingReminder24hEmailInput {
  customerName: string;
  bookingCode: string;
  workshopName: string;
  workshopAddress: string;
  serviceLabel: string;
  scheduledDate: string;
  scheduledTime: string;
  manageUrl: string;
}

export function buildBookingReminder24hEmail(
  input: BookingReminder24hEmailInput
): EmailMessageContent {
  const firstName = input.customerName.trim().split(/\s+/)[0] || "ciclista";
  const dateLabel = formatBookingDate(input.scheduledDate);
  const timeLabel = formatBookingTime(input.scheduledTime);

  const bodyHtml = `
    <p style="margin:0 0 16px;">Hola <strong>${escapeHtml(firstName)}</strong>, te recordamos que mañana tienes hora agendada en <strong>${escapeHtml(input.workshopName)}</strong>.</p>
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#F7FBFE;border:1px solid #ADE8F4;border-radius:16px;padding:18px 20px;font-size:14px;">
      <tr><td style="padding:6px 0;color:#4A5872;">Código de reserva</td><td align="right" style="padding:6px 0;font-weight:800;color:#023E8A;font-family:monospace;">${escapeHtml(input.bookingCode)}</td></tr>
      <tr><td style="padding:6px 0;color:#4A5872;">Servicio</td><td align="right" style="padding:6px 0;font-weight:700;color:#0B132B;">${escapeHtml(input.serviceLabel)}</td></tr>
      <tr><td style="padding:6px 0;color:#4A5872;">Fecha y hora</td><td align="right" style="padding:6px 0;font-weight:700;color:#0B132B;">${escapeHtml(dateLabel)} · ${escapeHtml(timeLabel)} hrs</td></tr>
      <tr><td style="padding:6px 0;color:#4A5872;">Dirección</td><td align="right" style="padding:6px 0;font-weight:600;color:#0B132B;">${escapeHtml(input.workshopAddress)}</td></tr>
    </table>
    <p style="margin:18px 0 0;font-size:13px;color:#4A5872;">Si necesitas revisar los detalles o comunicarte con el taller, puedes abrir tu ficha de reserva desde el botón inferior.</p>
  `;

  return {
    subject: `Recordatorio de tu hora mañana · ${input.workshopName} (${input.bookingCode})`,
    html: renderEmailShell({
      preheader: `Mañana ${dateLabel} a las ${timeLabel} hrs en ${input.workshopName}.`,
      badgeText: "Recordatorio 24 h",
      title: "Tu hora en taller es mañana",
      bodyHtml,
      ctaLabel: "Ver mi reserva",
      ctaUrl: input.manageUrl,
    }),
    text: `Hola ${firstName}, recordatorio de tu reserva ${input.bookingCode} en ${input.workshopName}.\nServicio: ${input.serviceLabel}\nFecha y hora: ${dateLabel} ${timeLabel} hrs\nDirección: ${input.workshopAddress}\nVer reserva: ${input.manageUrl}`,
  };
}
