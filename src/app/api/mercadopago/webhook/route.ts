import { NextResponse, type NextRequest } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  fetchMercadoPagoPayment,
  getValidWorkshopSellerToken,
  verifyMercadoPagoWebhookSignature,
} from "@/lib/payments/mercadopago";
import {
  notifyBookingConfirmed,
  notifyWorkshopNewBooking,
} from "@/lib/notifications/dispatch";
import type { Json } from "@/types/database";

export async function GET() {
  return NextResponse.json({ ok: true, provider: "mercadopago" });
}

export async function POST(request: NextRequest) {
  const admin = createAdminClient();
  if (!admin) {
    return NextResponse.json(
      { ok: false, error: "Servidor sin clave de servicio configurada." },
      { status: 500 }
    );
  }

  const rawText = await request.text();
  let body: Record<string, unknown> = {};
  if (rawText) {
    try {
      body = JSON.parse(rawText) as Record<string, unknown>;
    } catch {
      body = {};
    }
  }

  const searchParams = request.nextUrl.searchParams;
  const dataObj = (body.data ?? {}) as Record<string, unknown>;
  const dataId =
    (typeof dataObj.id === "string" || typeof dataObj.id === "number"
      ? String(dataObj.id)
      : null) ||
    searchParams.get("data.id") ||
    searchParams.get("id");

  const topic =
    (typeof body.type === "string" ? body.type : null) ||
    (typeof body.topic === "string" ? body.topic : null) ||
    searchParams.get("type") ||
    searchParams.get("topic") ||
    "unknown";

  const xSignature = request.headers.get("x-signature");
  const xRequestId = request.headers.get("x-request-id");

  if (
    !verifyMercadoPagoWebhookSignature({
      xSignature,
      xRequestId,
      dataId,
    })
  ) {
    return NextResponse.json(
      { ok: false, error: "Firma de webhook inválida." },
      { status: 401 }
    );
  }

  if (topic !== "payment" || !dataId) {
    return NextResponse.json({ ok: true, ignored: true, topic });
  }

  const workshopIdParam = Number(searchParams.get("workshop_id"));
  let accessToken = process.env.MERCADOPAGO_ACCESS_TOKEN?.trim() || "";
  if (Number.isInteger(workshopIdParam) && workshopIdParam > 0) {
    const sellerCreds = await getValidWorkshopSellerToken(workshopIdParam);
    if (sellerCreds?.accessToken) {
      accessToken = sellerCreds.accessToken;
    }
  }

  if (!accessToken) {
    return NextResponse.json(
      { ok: false, error: "Token de Mercado Pago no configurado." },
      { status: 500 }
    );
  }

  let mpPayment;
  try {
    mpPayment = await fetchMercadoPagoPayment(dataId, accessToken);
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "No se pudo consultar el pago en MP.";
    console.error("[icibici mp webhook] Error consultando pago:", message);
    return NextResponse.json({ ok: false, error: message }, { status: 502 });
  }

  const eventKey = `mp:payment:${mpPayment.id}:${mpPayment.status}`;
  const { error: eventInsertError } = await admin
    .from("payment_webhook_events")
    .insert({
      provider: "mercadopago",
      event_key: eventKey,
      topic,
      external_id: String(mpPayment.id),
      status: "received",
      payload: body as NonNullable<Json>,
    });

  if (eventInsertError) {
    if (eventInsertError.code === "23505") {
      return NextResponse.json({ ok: true, deduplicated: true, eventKey });
    }
    console.error(
      "[icibici mp webhook] Error registrando evento:",
      eventInsertError
    );
    return NextResponse.json(
      { ok: false, error: "Error registrando idempotencia del webhook." },
      { status: 500 }
    );
  }

  const bookingCode = mpPayment.external_reference?.trim();
  if (!bookingCode) {
    await admin
      .from("payment_webhook_events")
      .update({ status: "ignored", processed_at: new Date().toISOString() })
      .eq("event_key", eventKey);
    return NextResponse.json({ ok: true, ignored: true, reason: "no_ref" });
  }

  const { data: booking } = await admin
    .from("bookings")
    .select(
      `
      id,
      workshop_id,
      booking_code,
      guest_token,
      status,
      payment_status,
      payment_method,
      customer_name,
      customer_email,
      customer_phone,
      preferred_notification_channel,
      bike_brand,
      bike_model,
      bike_type_slug,
      bike_brake_type,
      bike_drivetrain_type,
      notes,
      service_label,
      scheduled_date,
      scheduled_time,
      price_clp,
      discount_clp,
      coupon_code,
      pickup_qr_code,
      workshops(name, address)
    `
    )
    .eq("booking_code", bookingCode)
    .maybeSingle();

  if (!booking) {
    await admin
      .from("payment_webhook_events")
      .update({
        status: "ignored",
        error_message: `Reserva ${bookingCode} no encontrada.`,
        processed_at: new Date().toISOString(),
      })
      .eq("event_key", eventKey);
    return NextResponse.json({ ok: true, ignored: true, bookingCode });
  }

  const mpStatus = mpPayment.status;
  let nextPaymentStatus = booking.payment_status;
  let nextBookingStatus = booking.status;
  let sendConfirmation = false;

  if (mpStatus === "approved") {
    const wasPending =
      booking.status === "pending_payment" || booking.payment_status === "pending";
    nextPaymentStatus = "paid";
    if (booking.status === "pending_payment" || booking.status === "expired") {
      nextBookingStatus = "confirmed";
    }
    sendConfirmation = wasPending;
  } else if (mpStatus === "rejected" || mpStatus === "cancelled") {
    if (booking.payment_status === "pending") {
      nextPaymentStatus = "failed";
    }
  } else if (mpStatus === "refunded" || mpStatus === "charged_back") {
    nextPaymentStatus = "refunded";
  }

  await admin
    .from("bookings")
    .update({
      mp_payment_id: String(mpPayment.id),
      mp_payment_status: mpStatus,
      payment_status: nextPaymentStatus,
      status: nextBookingStatus,
      payment_expires_at:
        mpStatus === "approved" ? null : undefined,
    })
    .eq("id", booking.id);

  if (sendConfirmation && booking.customer_email) {
    const ws = Array.isArray(booking.workshops)
      ? booking.workshops[0]
      : booking.workshops;

    await Promise.allSettled([
      notifyBookingConfirmed({
        bookingId: booking.id,
        email: booking.customer_email,
        phone: booking.customer_phone,
        preferredChannel: booking.preferred_notification_channel,
        payload: {
          customerName: booking.customer_name,
          bookingCode: booking.booking_code,
          workshopName: ws?.name ?? "Taller icibici",
          workshopAddress: ws?.address ?? "",
          serviceLabel: booking.service_label,
          scheduledDate: booking.scheduled_date,
          scheduledTime: booking.scheduled_time,
          priceClp: booking.price_clp,
          discountClp: booking.discount_clp ?? 0,
          couponCode: booking.coupon_code,
          pickupQrCode: booking.pickup_qr_code,
          guestToken: booking.guest_token,
          bikeBrand: booking.bike_brand,
          bikeModel: booking.bike_model,
          bikeTypeSlug: booking.bike_type_slug,
          bikeBrakeType: booking.bike_brake_type,
          bikeDrivetrainType: booking.bike_drivetrain_type,
          notes: booking.notes,
          paymentMethod: booking.payment_method,
          paymentStatus: nextPaymentStatus,
          paymentReference: String(mpPayment.id),
        },
      }),
      notifyWorkshopNewBooking({
        bookingId: booking.id,
        workshopId: booking.workshop_id,
        payload: {
          workshopName: ws?.name ?? "Taller icibici",
          bookingCode: booking.booking_code,
          serviceLabel: booking.service_label,
          scheduledDate: booking.scheduled_date,
          scheduledTime: booking.scheduled_time,
          priceClp: booking.price_clp,
          discountClp: booking.discount_clp ?? 0,
          couponCode: booking.coupon_code,
          paymentMethod: booking.payment_method,
          paymentStatus: nextPaymentStatus,
          customerName: booking.customer_name,
          customerEmail: booking.customer_email,
          customerPhone: booking.customer_phone,
          bikeBrand: booking.bike_brand,
          bikeModel: booking.bike_model,
          bikeTypeSlug: booking.bike_type_slug,
          bikeBrakeType: booking.bike_brake_type,
          bikeDrivetrainType: booking.bike_drivetrain_type,
          notes: booking.notes,
        },
      }),
    ]);
  }

  await admin
    .from("payment_webhook_events")
    .update({
      booking_id: booking.id,
      status: "processed",
      processed_at: new Date().toISOString(),
    })
    .eq("event_key", eventKey);

  return NextResponse.json({
    ok: true,
    bookingCode: booking.booking_code,
    mpStatus,
    bookingStatus: nextBookingStatus,
    paymentStatus: nextPaymentStatus,
  });
}
